const {chromium} = require('playwright-core');
const path = require('node:path');
const assert = require('node:assert');
(async()=>{
 const dir=path.resolve(__dirname,process.argv[3] || 'muteM');
 const browser=await chromium.launchPersistentContext('',{
   executablePath:process.argv[2],headless:true,
   args:['--disable-extensions-except='+dir,'--load-extension='+dir,'--autoplay-policy=no-user-gesture-required']
 });
 try {
 const worker=browser.serviceWorkers()[0] || await browser.waitForEvent('serviceworker',{timeout:7000});
 console.log(worker.url());
 await worker.evaluate(()=>ensureAudioDocument());
 assert.strictEqual(await worker.evaluate(()=>audio({type:'active',tabId:1})),false);
 await worker.evaluate(()=>chrome.offscreen.closeDocument());
 const page=await browser.newPage();
 page.on('console',msg=>console.log(msg.text()));
 await page.goto(new URL('audio.html',worker.url()).href);
 const result=await page.evaluate(async()=>{
   const gen=new AudioContext({sampleRate:48000});
   const osc=gen.createOscillator(),dest=gen.createMediaStreamDestination();
   osc.connect(dest);osc.start();
   navigator.mediaDevices.getUserMedia=async()=>dest.stream;
   await start({tabId:1});
   const {ctx,node}=sessions.get(1);
   const meter=ctx.createAnalyser();node.connect(meter);
   const data=new Float32Array(2048);
   await new Promise(r=>setTimeout(r,800));
   meter.getFloatTimeDomainData(data);
   await stop(1);
   await gen.close();
   return {peak:Math.max(...data),state:ctx.state,tracks:dest.stream.active};
 });
 console.log(result);assert(result.peak>0 && result.state==='closed' && !result.tracks);
 } finally {await browser.close()}
})();
