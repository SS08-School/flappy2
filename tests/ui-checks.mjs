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
    f.app.sync({loaded:true,screen,busy:true});f.app.sync({loaded:true,screen,busy:false});f.app.close();
  }
  assert.equal(initial,6);assert.equal(f.stats().paints,initial,'twenty menu/run cycles reuse all existing button bitmaps');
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
