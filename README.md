# muteM

إضافة محلية لمتصفحي Brave وChrome.

مشروع مفتوح المصدر برخصة [MIT](LICENSE). تبقى تراخيص مكتبات الطرف الثالث محفوظة في [muteM/LICENSE](muteM/LICENSE) وإشعارات processor.js.

1. افتح `brave://extensions` في Brave أو `chrome://extensions` في Chrome وفعّل وضع المطوّر.
2. اضغط **Load unpacked** واختر مجلد المشروع `mute` أو مجلد الإضافة `muteM` داخله، ثم اضغط **Select Folder**. يكفي اختيار أحدهما. إذا كان عندك ملف ZIP فقط، فكّ ضغطه أولًا واختر المجلد الذي يحتوي على `manifest.json`.
3. افتح فيديو يوتيوب واضغط أيقونة الإضافة من قائمة الإضافات. تظهر ON عند التشغيل. اضغط مرة أخرى لإيقافها.

تعمل على صوت التبويب بالكامل حتى توقفها أو تغلق التبويب أو تغادر يوتيوب. لا تسجل الصوت ولا ترسله إلى خادم. إذا ظهرت علامة تعجب، تأكد أنك في يوتيوب ثم حدّث الصفحة وأعد المحاولة.

يحوّل الفلتر الصوت إلى قناة واحدة ويستخدم GTCRN لتحسين الكلام. قد تبقى آلات أو أصوات غنائية، وقد تتغيّر نبرة الكلام أو يتأخر الصوت قليلاً.

## Development

The unpacked muteM folder is self-contained. The worklet and WASM come from @sapphi-red/web-noise-suppressor 0.4.2 (MIT). The worklet sends a ready notification after initialization. See LICENSE and inline notices in processor.js.

Run npm ci and node test.cjs with the path to a Chromium executable as its argument. The smoke test uses a synthetic stream in an isolated profile.
