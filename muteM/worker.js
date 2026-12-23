const audio = message => chrome.runtime.sendMessage({target:"audio", ...message});
const exists = async () => (await chrome.runtime.getContexts({contextTypes:["OFFSCREEN_DOCUMENT"]})).length > 0;
const youtube = url => /^https:\/\/(?:[\w-]+\.)*youtube\.com\//i.test(url || "");

async function badge(tabId, text = "", title = chrome.runtime.getManifest().action.default_title) {
  await Promise.all([
    chrome.action.setBadgeBackgroundColor({tabId, color:text === "!" ? "#ffaf70" : "#53efbf"}),
    chrome.action.setBadgeText({tabId, text}),
    chrome.action.setTitle({tabId, title})
  ]);
}

let queue = Promise.resolve();
function enqueue(job) {
  queue = queue.then(job).catch(console.error);
}

async function ensureAudioDocument() {
  if (await exists()) return;
  await chrome.offscreen.createDocument({
    url: new URL("audio.html", self.location.href).href,
    reasons: ["USER_MEDIA"],
    justification: "Filter YouTube tab audio locally while the user listens."
  });
}

chrome.action.onClicked.addListener(tab => enqueue(async () => {
  const tabId = tab.id;
  try {
    if (!youtube(tab.url)) return await badge(tabId, "!", "افتح فيديو على يوتيوب ثم اضغط هنا");
    await ensureAudioDocument();
    if (await audio({type:"active", tabId})) {
      await audio({type:"stop", tabId});
      return await badge(tabId);
    }
    await badge(tabId, "…", "جارٍ تشغيل عزل الكلام");
    const streamId = await chrome.tabCapture.getMediaStreamId({targetTabId:tabId});
    const result = await audio({type:"start", streamId, tabId});
    if (!result?.ok) throw Error(result?.error || "Audio unavailable");
    await badge(tabId, "ON", "muteM • اضغط لاستعادة الصوت الأصلي");
  } catch (error) {
    console.error(error);
    await badge(tabId, "!", "تعذّر التشغيل. حدّث صفحة يوتيوب وجرّب مرة ثانية");
  }
}));

chrome.runtime.onMessage.addListener(message => {
  if (message.type === "ended") enqueue(() => badge(message.tabId, message.failed ? "!" : ""));
});

// activeTab access expires on a cross-origin navigation.
chrome.tabs.onUpdated.addListener((tabId, change, tab) => {
  if (change.status !== "loading" || youtube(tab.url)) return;
  enqueue(async () => {
    if (await exists() && await audio({type:"active", tabId})) {
      await audio({type:"stop", tabId});
      await badge(tabId);
    }
  });
});
