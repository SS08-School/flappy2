import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import { SessionDemo, countdown, visibleScore, visibleStat } from '../public/session-demo.mjs';
import { webcrypto } from 'node:crypto';
import { createClient } from './client-checks.mjs';
if(!globalThis.crypto)globalThis.crypto=webcrypto;

async function fixture(){
  const nodes=new Map(),timers=new Map(),sounds=[],homes=[];
  let now=Date.UTC(2026,11,21,12),paints=0,ranks=0,timerID=0,focuses=0,unlocks=0;
  const context={clearRect(){},save(){},restore(){},beginPath(){},rect(){},clip(){}};
  const el=id=>nodes.get(id)||nodes.set(id,{
    style:{},value:'',hidden:false,disabled:false,events:{},attributes:{},
    scrollHeight:1400,clientHeight:196,scrollTop:0,
    addEventListener(type,fn){this.events[type]=fn;},setAttribute(name,value){this.attributes[name]=value;},
    getContext(){return context;},blur(){},
  }).get(id);
  const model=new SessionDemo({now:()=>now});
  const source=(await readFile(new URL('../public/game-ui.mjs',import.meta.url),'utf8')).replace(/^import .*;\r?$/gm,'').replace(/^export /gm,'');
  const app=new vm.Script(source+`;createGameUI({model,onChange(){},onHome:options=>homes.push(options),onLeaderboard(){},focusGame:focusGame,unlockAudio,onAccountSuccess,onLogout})`).runInNewContext({
    document:{getElementById:el},model,homes,focusGame:()=>focuses++,unlockAudio:()=>unlocks++,onAccountSuccess:()=>sounds.push('point'),onLogout:()=>sounds.push('die'),
    SessionDemo,countdown,visibleScore,visibleStat,Date:class extends Date{static now(){return now;}},Math,
    setTimeout(fn,delay){timers.set(++timerID,{fn,delay});return timerID;},clearTimeout:id=>timers.delete(id),
    paintButton(){paints++;},textWidth:text=>String(text).length*5,fitText:text=>text,
    drawText(){},drawUI(){},drawPanel(){},drawRank(){ranks++;},drawNumber(){},
  });
  app.load();
  return {app,el,model,sounds,homes,timers,stats:()=>({paints,ranks,focuses,unlocks}),advance:()=>{now+=1000;app.tick();},newWeek:()=>{now=model.endsAt;app.tick();},finishSuccess(){const timer=[...timers.values()].at(-1);assert.equal(timer.delay,1000);timer.fn();}};
}

export async function checkMenuWork(){
  const f=await fixture(),initial=f.stats().paints;
  for(let cycle=0;cycle<20;cycle++)for(const screen of ['home','ready','playing','hit','over','home']){
    f.app.sync({loaded:true,screen,busy:true,fullscreenAvailable:true});f.app.sync({loaded:true,screen,busy:false,fullscreenAvailable:true});f.app.close();
    assert.equal(f.el('fullscreen-button').hidden,screen==='playing'||screen==='hit','fullscreen control hides throughout flight and falling, then returns after the run');
  }
  assert.equal(initial,7);assert.equal(f.stats().paints,initial,'twenty menu/run cycles reuse all existing button bitmaps');
  f.app.sync({loaded:true,screen:'home',busy:false,fullscreenAvailable:false});
  assert.equal(f.el('fullscreen-button').hidden,true,'unsupported page fullscreen has no useless control');
  f.app.sync({loaded:true,screen:'home',busy:false,fullscreenAvailable:true});
  assert.equal(f.el('fullscreen-button').hidden,false,'supported fullscreen remains available outside flights');
  assert.equal(f.stats().focuses,0,'closing an already closed panel causes no focus/layout work');
  f.app.resize(288,336);assert.equal(f.stats().paints,initial,'same-size layout reuses button art');
  f.app.openLeaderboard();const ranks=f.stats().ranks;
  for(let i=0;i<30;i++)f.advance();
  assert.equal(f.stats().ranks,ranks,'countdown ticks do not rebuild fifty unchanged leaderboard rows');
  f.newWeek();assert.equal(f.stats().ranks,ranks+50,'weekly reset refreshes the rows');
  const client=await createClient();client.tick(.01);let writes=0;
  for(const [object,key] of [[client.elements.get('play-controls'),'hidden'],[client.elements.get('play-button'),'disabled'],[client.elements.get('play-controls').style,'opacity'],[client.elements.get('game-ui').style,'opacity']]){
    let value=object[key];Object.defineProperty(object,key,{get:()=>value,set:next=>{writes++;value=next;}});
  }
  for(let i=0;i<240;i++)client.tick(1/240);
  assert.equal(writes,0,'unchanged menu controls cause no DOM writes at 240 Hz');
  return 'Menu performance: 1,440 redundant button rebuilds reduced to zero across twenty cycles; unchanged controls and countdown rows are reused.';
}

export async function checkAccountSounds(){
  const f=await fixture();f.el('account-button').events.click();
  const submit=()=>f.el('account-form').events.submit({preventDefault(){}});
  f.el('account-user').value='Bird Tester';f.el('account-pass').value=f.el('account-confirm').value='demo';
  await submit();assert.deepEqual(f.sounds,[],'failed registration is silent');
  f.el('account-user').value='BirdTester';await submit();
  assert.deepEqual(f.sounds,['point'],'registration success plays one point');
  await submit();assert.deepEqual(f.sounds,['point'],'repeated submit during Success does not replay audio');
  f.finishSuccess();f.el('account-button').events.click();f.el('logout-button').events.click();
  assert.deepEqual(f.sounds,['point','die']);assert.equal(f.model.current,null);
  assert.equal(f.homes.at(-1).silent,true,'logout returns home without swoosh or cutting off die');
  f.el('account-button').events.click();f.el('account-user').value='BirdTester';f.el('account-pass').value='wrong';
  await f.el('login-button').events.click();assert.deepEqual(f.sounds,['point','die'],'failed login is silent');
  f.el('account-pass').value='demo';await f.el('login-button').events.click();
  assert.deepEqual(f.sounds,['point','die','point'],'successful existing-session login plays point');
  assert.equal(f.stats().unlocks,5,'audio unlock runs inside each accepted submit/logout gesture');
  return 'Account audio: point once on successful registration/login, die on logout, silent failures and gesture-time unlock passed.';
}

export async function checkAccountNavigation(){
  const f=await fixture(),account=()=>f.el('account-button').events.click(),back=()=>f.el('panel-back').events.click();
  account();assert.equal(f.el('account-form').hidden,false);
  account();assert.equal(f.app.modalActive,false,'Account toggles the registration panel closed');
  await f.model.register('BirdTester','demo','demo');
  account();assert.equal(f.el('logout-button').hidden,false);
  account();assert.equal(f.app.modalActive,false,'username button toggles the profile closed');
  f.app.openLeaderboard();f.el('leaderboard-scroll').scrollTop=210;
  account();assert.equal(f.el('logout-button').hidden,false);
  back();assert.equal(f.el('leaderboard-scroll').hidden,false,'Back restores the board immediately');
  assert.equal(f.el('leaderboard-scroll').scrollTop,210,'account detour preserves board position');
  account();account();assert.equal(f.el('leaderboard-scroll').hidden,false,'Account toggles back to the board');
  assert.equal(f.el('leaderboard-scroll').scrollTop,210);
  assert.deepEqual(f.homes,[],'account detours do not trigger a home scene or fade');
  assert.deepEqual(f.sounds,[],'account detours do not play transition sounds');
  f.app.close();account();back();assert.equal(f.app.modalActive,false,'scene reset discards the previous account origin');
  f.app.openLeaderboard();assert.equal(f.el('leaderboard-scroll').scrollTop,0,'a fresh board visit still starts at the top');

  const registration=await fixture();registration.app.openLeaderboard();registration.el('leaderboard-scroll').scrollTop=170;
  registration.el('account-button').events.click();
  registration.el('account-user').value='BirdPilot';registration.el('account-pass').value=registration.el('account-confirm').value='demo';
  await registration.el('account-form').events.submit({preventDefault(){}});registration.finishSuccess();
  assert.equal(registration.el('leaderboard-scroll').hidden,false,'successful registration returns to its originating board');
  assert.equal(registration.el('leaderboard-scroll').scrollTop,170);
  assert.deepEqual(registration.sounds,['point']);assert.deepEqual(registration.homes,[]);
  registration.el('account-button').events.click();registration.el('logout-button').events.click();
  assert.equal(registration.app.modalActive,false,'logout always leaves the panel');
  assert.equal(registration.homes.length,1,'logout still returns home');
  registration.el('account-button').events.click();registration.el('panel-back').events.click();
  assert.equal(registration.app.modalActive,false,'logout cannot leave a stale leaderboard return');
  return 'Account navigation: toggles, immediate leaderboard return, preserved scroll, success return and reset/logout history passed.';
}

export async function checkLeaderboardDrag(){
  for(const zoom of [1,2,3.25]){
    const f=await fixture();f.app.openLeaderboard();
    const track=f.el('leaderboard-track'),scroll=f.el('leaderboard-scroll'),captures=[];
    const scale=2*zoom,viewport=parseFloat(track.style.height)/2,travel=(viewport-16)*scale;
    track.getBoundingClientRect=()=>({left:40,top:80,width:5*scale,height:viewport*scale});
    track.setPointerCapture=id=>captures.push(id);
    const pointer=(type,id,y,x=3,button=0)=>track.events[type]({pointerId:id,clientX:40+x*scale,clientY:80+y*scale,button,preventDefault(){}});
    pointer('pointerdown',1,viewport-2);pointer('pointermove',1,40);
    assert.equal(scroll.scrollTop,0,'empty-track taps and moves do not scroll');
    assert.deepEqual(captures,[],'empty track never captures a pointer');
    pointer('pointerdown',1,8,.25);
    assert.deepEqual(captures,[],'blank margin beside the thumb is not draggable');
    pointer('pointerdown',1,8);
    assert.deepEqual(captures,[1]);assert.equal(scroll.scrollTop,0,'grabbing the thumb never jumps the list');
    const range=scroll.scrollHeight-scroll.clientHeight,start=80+8*scale;
    track.events.pointermove({pointerId:2,clientY:start+travel/2});
    assert.equal(scroll.scrollTop,0,'another finger cannot move the grabbed thumb');
    track.events.pointerup({pointerId:2});
    track.events.pointermove({pointerId:1,clientY:start+travel/2});
    assert.equal(scroll.scrollTop,range/2,'drag distance matches the visible thumb travel at every display scale');
    track.events.pointermove({pointerId:1,clientY:start+travel*2});assert.equal(scroll.scrollTop,range,'drag clamps at bottom');
    track.events.pointermove({pointerId:1,clientY:start-travel});assert.equal(scroll.scrollTop,0,'drag clamps at top');
    track.events.pointercancel({pointerId:1});
    track.events.pointermove({pointerId:1,clientY:start+travel/2});assert.equal(scroll.scrollTop,0,'cancel ends the drag');
    pointer('pointerdown',3,8);f.app.close();
    track.events.pointermove({pointerId:3,clientY:start+travel});assert.equal(scroll.scrollTop,0,'closing the panel cancels an active drag');
  }
}
