const sessions = new Map();

async function stop(tabId) {
  const session = sessions.get(tabId);
  if (!session) return;
  sessions.delete(tabId);
  session.node?.port.postMessage("destroy");
  session.stream.getTracks().forEach(track => track.stop());
  await session.ctx?.close();
}

async function start({tabId, streamId}) {
  const stream = await navigator.mediaDevices.getUserMedia({
    video:false, audio:{mandatory:{chromeMediaSource:"tab", chromeMediaSourceId:streamId}}
  });
  const session = {stream};
  sessions.set(tabId, session);
  const end = async failed => {
    if (sessions.get(tabId) !== session) return;
    await stop(tabId);
    await chrome.runtime.sendMessage({type:"ended", tabId, failed});
  };
  stream.getAudioTracks()[0].onended = () => end(false);
  const ctx = session.ctx = new AudioContext({sampleRate:48000, latencyHint:"interactive"});
  const source = ctx.createMediaStreamSource(stream);
  source.connect(ctx.destination);
  await ctx.resume();
  const [wasmBinary] = await Promise.all([
    fetch("gtcrn.wasm").then(response => response.arrayBuffer()),
    ctx.audioWorklet.addModule("processor.js")
  ]);
  // Downmix stereo before inference to emphasize centered dialogue.
  const node = session.node = new AudioWorkletNode(ctx, "@sapphi-red/web-noise-suppressor/gtcrn", {
    channelCount:1, channelCountMode:"explicit", outputChannelCount:[1],
    processorOptions:{maxChannels:1, wasmBinary}
  });
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(Error("Model timeout")), 5000);
    node.onprocessorerror = () => reject(Error("Processor failed"));
    node.port.onmessage = ({data}) => {
      if (data === "ready") {
        clearTimeout(timer);
        resolve();
      }
    };
  });
  node.onprocessorerror = () => end(true);
  source.disconnect();
  source.connect(node).connect(ctx.destination);
  return {ok:true};
}

chrome.runtime.onMessage.addListener((message, sender, respond) => {
  if (message.target !== "audio") return;
  const {type, tabId} = message;
  if (type === "active") {
    respond(sessions.has(tabId));
    return;
  }
  (type === "start" ? start(message) : stop(tabId)).then(result => respond(result ?? true))
    .catch(async error => {
      await stop(tabId);
      respond({ok:false, error:String(error)});
    });
  return true;
});
