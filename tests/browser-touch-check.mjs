// Local-only Chrome touch-input regression driver. Unlike dispatchEvent(), CDP
// touch input exercises the browser's native pointer/touch/click synthesis.
// Requires Node 22+; run against an isolated headless Chrome with a localhost
// debugging port. This driver is never served or imported by the game.
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
const [base='http://localhost:3000',debug='http://127.0.0.1:9332']=process.argv.slice(2);
let targets;
for(let attempt=0;attempt<100;attempt++){
  try{targets=await(await fetch(debug+'/json/list')).json();break;}
  catch{await new Promise(resolve=>setTimeout(resolve,50));}
}
if(!targets)throw Error('Isolated Chrome debugging endpoint did not become ready');
const target=targets.find(page=>page.type==='page');
if(!target)throw Error('Isolated Chrome has no test page');
const socket=new WebSocket(target.webSocketDebuggerUrl),pending=new Map();let serial=0;
await new Promise((resolve,reject)=>{socket.addEventListener('open',resolve,{once:true});socket.addEventListener('error',reject,{once:true});});
socket.addEventListener('message',event=>{
  const message=JSON.parse(event.data),request=pending.get(message.id);if(!request)return;
  pending.delete(message.id);clearTimeout(request.timer);
  if(message.error)request.reject(Error(message.error.message));else request.resolve(message.result);
});
socket.addEventListener('close',()=>{for(const request of pending.values()){clearTimeout(request.timer);request.reject(Error('Test browser closed'));}pending.clear();});
const command=(method,params={})=>new Promise((resolve,reject)=>{
  const id=++serial,timer=setTimeout(()=>{pending.delete(id);reject(Error('Timed out: '+method));},10000);
  pending.set(id,{resolve,reject,timer});socket.send(JSON.stringify({id,method,params}));
});
const evaluate=async expression=>{
  const value=await command('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});
  if(value.exceptionDetails)throw Error(JSON.stringify(value.exceptionDetails));return value.result.value;
};
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function until(expression,label){for(let i=0;i<160;i++){if(await evaluate(expression))return;await wait(50);}throw Error(label);}
async function tapAt(x,y){
  await command('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1,radiusX:2,radiusY:2,force:1}]});
  await wait(60);await command('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await wait(100);
}
async function tap(id){
  const point=await evaluate(`(()=>{const e=document.getElementById(${JSON.stringify(id)}),r=e.getBoundingClientRect();if(e.hidden||e.disabled||!r.width||!r.height)throw Error('Not tappable: '+e.id);return{x:r.x+r.width/2,y:r.y+r.height/2};})()`);
  await tapAt(point.x,point.y);
}
async function scoreTop(){
  return evaluate(`(()=>{const c=document.getElementById('game'),r=c.getBoundingClientRect(),d=c.height/r.height,w=Math.ceil(70*d),h=Math.ceil(150*d),pixels=c.getContext('2d').getImageData(Math.floor((c.width-w)/2),0,w,h).data;for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4;if(pixels[i]<80&&pixels[i+1]<80&&pixels[i+2]<80)return y/d;}return null;})()`);
}
const results=[];
try{
  await command('Page.enable');
  await command('Page.addScriptToEvaluateOnNewDocument',{source:`
    try{localStorage.setItem('flappy-best','9999');localStorage.setItem('flabby-guest','{"best":8888}');}catch{}
    window.spriteScales={};
    const draw=CanvasRenderingContext2D.prototype.drawImage;
    CanvasRenderingContext2D.prototype.drawImage=function(image,...args){
      if(this.canvas.id==='game'&&args.length===8){
        const key=args[2]===34&&args[3]===24?'bird':args[0]===584&&args[1]===182&&args[2]===114&&args[3]===100?'tutorial':null;
        if(key){const m=this.getTransform();spriteScales[key]={scale:Math.hypot(m.a,m.b),width:args[6],height:args[7]};}
      }
      return draw.call(this,image,...args);
    };
  `});
  await command('Emulation.setDeviceMetricsOverride',{width:414,height:896,deviceScaleFactor:2,mobile:true,screenWidth:414,screenHeight:896});
  await command('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});
  await command('Emulation.setFocusEmulationEnabled',{enabled:true});
  await command('Page.navigate',{url:base});
  await until(`document.getElementById('account-button')&&!document.getElementById('account-button').hidden&&!document.getElementById('account-button').disabled`,'Game did not load');
  assert.equal(await evaluate(`localStorage.getItem('flappy-best')===null&&localStorage.getItem('flabby-guest')===null`),true,'loading testing mode clears legacy device scores');results.push('Legacy device BEST records are cleared');
  const layout=await evaluate(`(()=>{const r=document.getElementById('game-frame').getBoundingClientRect();return{background:getComputedStyle(document.body).backgroundImage,frame:[r.width,r.height],scroll:[document.documentElement.scrollWidth,document.documentElement.scrollHeight],viewport:[innerWidth,innerHeight]};})()`);
  assert.deepEqual(layout.frame,layout.viewport,'portrait game canvas fills the actual viewport, without decorative top/bottom bands');
  assert.deepEqual(layout.scroll,layout.viewport,'portrait layout never adds page scrolling');
  assert.equal(await evaluate(`getComputedStyle(document.documentElement).backgroundColor`),'rgb(222, 216, 149)');
  assert.equal(await evaluate(`getComputedStyle(document.body).backgroundColor`),'rgb(222, 216, 149)');results.push('iPhone portrait page fallback matches the ground sand color');
  const controls=await evaluate(`(()=>{const a=document.getElementById('account-button').getBoundingClientRect(),p=document.getElementById('play-controls').getBoundingClientRect(),s=Number(getComputedStyle(document.getElementById('game-ui')).zoom);return{account:a.top,play:p.bottom,ground:innerHeight-112*s};})()`);
  assert.ok(controls.account>=0&&controls.account<20,'Account is near the top edge, not inset by portrait letterboxing');
  assert.ok(controls.play<controls.ground&&controls.ground-controls.play<20,'Play/Leaderboard sit near the actual lower ground edge with complete borders');results.push('Portrait fills the screen, edge controls fit, and no page scrolling occurs');
  const safeAreas=await command('Emulation.setSafeAreaInsetsOverride',{insets:{top:44,bottom:34,left:0,right:0}}).then(()=>true).catch(()=>false);
  if(safeAreas){
    const safeTop=await evaluate(`document.getElementById('account-button').getBoundingClientRect().top`);
    assert.ok(safeTop>=44&&safeTop<60,'Account stays close to, but outside, an emulated iPhone top safe area');results.push('Account respects the iPhone top safe area');
  }
  if(process.env.TOUCH_TEST_SCREENSHOT){const image=await command('Page.captureScreenshot',{format:'png'});await writeFile(process.env.TOUCH_TEST_SCREENSHOT,Buffer.from(image.data,'base64'));}
  await evaluate(`Object.defineProperty(document,'fullscreenEnabled',{configurable:true,value:false});`);
  await until(`document.getElementById('fullscreen-button').hidden`,'Unsupported fullscreen button did not hide');
  await evaluate(`delete document.fullscreenEnabled;`);
  await until(`!document.getElementById('fullscreen-button').hidden`,'Supported fullscreen button did not return');results.push('Fullscreen control follows browser API availability');
  await evaluate(`window.touchClicks=[];document.addEventListener('click',event=>{const button=event.target.closest('button');if(button)touchClicks.push({id:button.id,trusted:event.isTrusted});},true);`);
  await tap('account-button');assert.equal(await evaluate(`document.getElementById('pixel-window').hidden`),false);results.push('Native Account tap opens its panel');
  await tap('account-button');assert.equal(await evaluate(`document.getElementById('pixel-window').hidden`),true);
  await tap('account-button');
  await evaluate(`for(const [id,value]of [['account-user','TouchTester'],['account-pass','TemporaryDemo123'],['account-confirm','TemporaryDemo123']]){const e=document.getElementById(id);e.value=value;e.dispatchEvent(new Event('input',{bubbles:true}));}`);
  await tap('register-button');await until(`document.getElementById('pixel-window').hidden`,'Native Register tap did not submit/close');results.push('Native Register tap submits the form');
  await tap('account-button');await tap('logout-button');assert.equal(await evaluate(`document.getElementById('account-button').getAttribute('aria-label')`),'Account');results.push('Native Logout tap works');
  await tap('account-button');
  await evaluate(`document.getElementById('account-user').value='touchtester';document.getElementById('account-pass').value='TemporaryDemo123';`);
  await tap('login-button');await until(`document.getElementById('pixel-window').hidden`,'Native Login tap did not close');results.push('Native Login tap works');
  await tap('account-button');await tap('panel-back');assert.equal(await evaluate(`document.getElementById('pixel-window').hidden`),true);
  await evaluate(`window.groundFadeSamples=[];new MutationObserver(()=>{const c=document.getElementById('game'),color=getComputedStyle(document.body).backgroundColor.match(/\\d+/g).slice(0,3).map(Number),pixel=Array.from(c.getContext('2d').getImageData(Math.floor(c.width/2),c.height-2,1,1).data).slice(0,3);groundFadeSamples.push({color,pixel});}).observe(document.documentElement,{attributes:true,attributeFilter:['style']});`);
  await tap('play-button');await until(`!document.getElementById('ready-back').hidden&&!document.getElementById('ready-back').disabled`,'Native Play tap did not open Ready');
  const scales=await evaluate(`(()=>{const c=document.getElementById('game'),b=document.getElementById('ready-back-art'),r=c.getBoundingClientRect();return{...spriteScales,ui:Number(getComputedStyle(document.getElementById('game-ui')).zoom),dpr:c.width/r.width,back:b.getBoundingClientRect().width/(b.width*2)};})()`);
  assert.ok(Math.abs(scales.bird.scale-scales.tutorial.scale)<.001,'player and tutorial bird share the same raster scale');
  assert.ok(Math.abs(scales.bird.scale-scales.ui*scales.dpr)<.001,'DOM buttons and canvas sprites share one display scale');
  assert.ok(Math.abs(scales.back-scales.ui)<.001,'Back preserves the custom sheet 1:2 conversion and common display scale');
  assert.ok(34*scales.ui/896>=.06&&34*scales.ui/896<=.069,'the portrait bird matches the iPhone video at roughly 6–7% of screen height');
  const back=await evaluate(`(()=>{const r=document.getElementById('ready-back').getBoundingClientRect();return{top:r.top,bottom:r.bottom,clip:document.getElementById('game-ui').style.clipPath};})()`);
  assert.ok(back.top>controls.ground,'mobile Ready Back stays below the flight area');
  const bottomInset=safeAreas?34:0;
  assert.ok(back.bottom<=896-bottomInset&&back.bottom>896-bottomInset-12,'mobile Ready Back sits near the bottom while clearing the Home inset');
  assert.equal(back.clip,'none','the relocated Back is not clipped by the ground');results.push('Ready Back sits at the safe bottom of the ground');
  results.push('Bird, Tap tutorial and Back retain their original relative pixel sizes');
  if(process.env.TOUCH_TEST_SCREENSHOT){const image=await command('Page.captureScreenshot',{format:'png'});await writeFile(process.env.TOUCH_TEST_SCREENSHOT.replace('.png','-ready.png'),Buffer.from(image.data,'base64'));}
  if(safeAreas){
    assert.ok(await scoreTop()>=52,'iPhone 11 score clears its 44px top safe area plus margin');
    await command('Emulation.setSafeAreaInsetsOverride',{insets:{top:59,bottom:34,left:0,right:0}});
    for(let i=0;i<40&&await scoreTop()<67;i++)await wait(50);
    assert.ok(await scoreTop()>=67,'a changed notch inset repositions the score even at the same viewport size');results.push('Score clears iPhone 11 and larger cutouts, including live inset changes');
  }
  await tap('ready-back');await until(`!document.getElementById('account-button').hidden&&!document.getElementById('play-button').disabled`,'Native Ready Back tap did not return home');results.push('Native Play and Back taps work');
  await tap('leaderboard-button');await until(`!document.getElementById('leaderboard-scroll').hidden&&!document.getElementById('panel-back').disabled`,'Native leaderboard tap failed');results.push('Native leaderboard tap works');
  const board=await evaluate(`(()=>{const r=document.getElementById('leaderboard-scroll').getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height*.8,end:r.y+r.height*.25};})()`);
  await command('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:board.x,y:board.y,id:1}]});
  for(let i=1;i<=12;i++){await command('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:board.x,y:board.y+(board.end-board.y)*i/12,id:1}]});await wait(20);}
  await command('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await wait(300);
  assert.ok(await evaluate(`document.getElementById('leaderboard-scroll').scrollTop>0`),'Native finger swipe did not scroll');results.push('Native finger swipe scrolls leaderboard');
  await tap('account-button');await until(`!document.getElementById('logout-button').hidden`,'Notch-safe Account button was covered by the leaderboard');
  await tap('panel-back');await until(`!document.getElementById('leaderboard-scroll').hidden`,'Account Back did not return to the leaderboard');
  assert.ok(await evaluate(`document.getElementById('leaderboard-scroll').scrollTop>0`),'Account detour lost the leaderboard position');results.push('Notch-safe Account/leaderboard navigation stays tappable');
  await tap('panel-back');await until(`!document.getElementById('play-button').disabled&&!document.getElementById('play-controls').hidden`,'Board Back tap failed');
  await evaluate(`window.fullscreenProbe={calls:0,error:null,changes:[]};const nativeFullscreen=document.documentElement.requestFullscreen;document.documentElement.requestFullscreen=function(...args){fullscreenProbe.calls++;return nativeFullscreen.apply(this,args).catch(error=>{fullscreenProbe.error=error.message;throw error;});};document.addEventListener('fullscreenchange',()=>fullscreenProbe.changes.push(!!document.fullscreenElement));`);
  await tap('fullscreen-button');await wait(300);
  const fullscreen=await evaluate('({...fullscreenProbe,active:!!document.fullscreenElement,enabled:document.fullscreenEnabled,clicks:touchClicks.slice(-3)})');
  assert.equal(fullscreen.calls,1,'Trusted fullscreen tap must invoke the browser API once');
  if(fullscreen.error){results.push('Trusted fullscreen tap reaches API (test browser refused: '+fullscreen.error+')');}
  else{
    assert.equal(fullscreen.active,true,JSON.stringify(fullscreen));
    await tap('fullscreen-button');await until(`!document.fullscreenElement`,'Native fullscreen tap did not exit');results.push('Trusted fullscreen taps enter and exit');
  }
  await tap('play-button');await until(`!document.getElementById('ready-back').hidden&&!document.getElementById('ready-back').disabled`,'Second Play failed');
  const field=await evaluate(`(()=>{const r=document.getElementById('game').getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height*.45};})()`);
  await tapAt(field.x,field.y);assert.equal(await evaluate(`document.getElementById('ready-back').hidden`),true);results.push('Native gameplay tap still flaps');
  assert.equal(await evaluate(`document.getElementById('fullscreen-button').hidden`),true,'Fullscreen sprite must disappear during the native-touch flight');results.push('Fullscreen sprite hides during flight');
  const lowerPixels=await evaluate(`(()=>{const c=document.getElementById('game'),y=Math.ceil(c.height*.94),data=c.getContext('2d').getImageData(0,y,c.width,c.height-y).data;let white=0;for(let i=0;i<data.length;i+=4)if(data[i]>245&&data[i+1]>245&&data[i+2]>245)white++;return{white,bottom:Array.from(data.slice(-4))};})()`);
  assert.equal(lowerPixels.white,0,'active flight has no stray white artwork below the ground');
  assert.deepEqual(lowerPixels.bottom,[222,216,149,255],'the actual ground sand reaches the bottom of the portrait canvas');results.push('Active flight has continuous sand and no white artwork below ground');
  await until(`!document.getElementById('play-controls').hidden&&!document.getElementById('play-button').disabled`,'Run did not finish');
  assert.equal(await evaluate(`localStorage.getItem('flappy-best')===null&&localStorage.getItem('flabby-guest')===null`),true,'finishing a run never recreates persistent scores');
  await tap('play-button');await until(`!document.getElementById('ready-back').hidden&&!document.getElementById('ready-back').disabled`,'Native Replay failed');results.push('Native Replay tap works');
  await command('Emulation.setDeviceMetricsOverride',{width:844,height:390,deviceScaleFactor:3,mobile:true,screenWidth:844,screenHeight:390});
  await until(`Math.abs(document.getElementById('game-frame').getBoundingClientRect().width-844)<1`,'Phone landscape did not fill the screen width');
  const landscape=await evaluate(`(()=>{const r=document.getElementById('game-frame').getBoundingClientRect();return[r.width,r.height,r.top,document.getElementById('ready-back').hidden];})()`);
  assert.deepEqual(landscape,[844,390,0,false],'rotation retains Ready and fills the entire phone viewport');results.push('Phone rotation fills landscape without side bars or resetting the screen');
  if(safeAreas){
    await command('Emulation.setSafeAreaInsetsOverride',{insets:{top:0,bottom:21,left:59,right:59}});
    const leftInset=await evaluate(`document.getElementById('ready-back').getBoundingClientRect().left-document.getElementById('game-frame').getBoundingClientRect().left`);
    assert.ok(leftInset>=59&&leftInset<69,'full-width landscape Back clears the phone notch with a small margin');results.push('Landscape controls clear the notch without side bars');
  }
  if(process.env.TOUCH_TEST_SCREENSHOT){const image=await command('Page.captureScreenshot',{format:'png'});await writeFile(process.env.TOUCH_TEST_SCREENSHOT.replace('.png','-landscape.png'),Buffer.from(image.data,'base64'));}
  const fades=await evaluate('groundFadeSamples');
  assert.ok(fades.some(q=>q.color.every(c=>c===0)),'page ground extension reaches full black during transitions');
  assert.ok(fades.some(q=>q.color[0]>0&&q.color[0]<222),'page ground extension has intermediate fade frames');
  assert.ok(fades.every(q=>q.color.every((c,i)=>Math.abs(c-q.pixel[i])<=2)),'the page extension and actual canvas sand share every sampled fade/flash color');results.push('Ground below the canvas fades and flashes with the rendered scene');
  const clicks=await evaluate('touchClicks');assert.ok(clicks.length>0&&clicks.every(event=>event.trusted),'Button actions must come from trusted browser clicks');
  console.log(JSON.stringify({passed:results,trustedClicks:clicks.length}));
}finally{
  await command('Browser.close').catch(()=>{});socket.close();
}
