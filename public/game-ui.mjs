import { SessionDemo, countdown, visibleScore, visibleStat } from './session-demo.mjs';
import { drawNumber } from './assets.mjs';
import { drawText, textWidth, fitText, drawUI, drawPanel, paintButton, drawRank } from './ui-art.mjs';

export function createGameUI({ onChange, onHome, onLeaderboard, focusGame, unlockAudio=()=>{}, onAccountSuccess=()=>{}, onLogout=()=>{}, model = new SessionDemo() }) {
  const el = id => document.getElementById(id);
  const panel=el('pixel-window'), art=el('pixel-window-art'), form=el('account-form');
  const scroll=el('leaderboard-scroll'), rows=el('leaderboard-rows'), track=el('leaderboard-track');
  const fields=[el('account-user'),el('account-pass'),el('account-confirm')];
  let kind=null,width=134,height=92,worldWidth=288,ground=336,safeTop=0,ready=false;
  let message='',busy=false,success=false,closeTimer=null,generation=0,lastSecond=-1,lastBlink=-1,lastSync='',currentScreen='home';
  let buttonKey='',staticButtonsPainted=false,boardWeek=null;
  let returnBoardScroll=null,drag=null;
  const place=(element,x,y,w,h)=>{Object.assign(element.style,{left:`${x*2}px`,top:`${y*2}px`});if(w!==undefined)element.style.width=`${w*2}px`;if(h!==undefined)element.style.height=`${h*2}px`;};
  const clearFields=()=>{for(const input of fields){input.value='';input.disabled=false;}};
  const fieldGeometry=()=>{const x=width<130?60:Math.max(73,Math.floor(width*.52));return{x,width:width-x-5};};
  const scrollbarGeometry=()=>{
    const range=Math.max(0,scroll.scrollHeight-scroll.clientHeight),viewport=height-28,travel=viewport-16;
    const progress=range>0?Math.max(0,Math.min(1,scroll.scrollTop/range)):0;
    return {range,viewport,travel,top:1+Math.round(progress*travel),height:14};
  };
  function buttonArt(){
    if(!ready)return;
    const label=model.current?.username??'ACCOUNT',maxWidth=Math.floor((worldWidth-50)/2),key=`${label}:${maxWidth}`;
    if(key!==buttonKey){
      buttonKey=key;paintButton(el('account-button-art'),'account',label,maxWidth);
      el('account-button').setAttribute('aria-label',model.current?`Account: ${model.current.username}`:'Account');
    }
    // Native bitmap sizes never change with home/ready/flight/fade states.
    // Reassigning canvas.width/height recreates their backing surfaces.
    if(!staticButtonsPainted){
      for(const [id,name] of [['ready-back','back'],['panel-back','back'],['login-button','login'],['register-button','register'],['logout-button','logout'],['fullscreen-button','fullscreen']])paintButton(el(id+'-art'),name);
      staticButtonsPainted=true;
    }
  }
  function layout(nextWidth=worldWidth,nextGround=ground,nextSafeTop=safeTop){
    drag=null;
    worldWidth=nextWidth;ground=nextGround;safeTop=nextSafeTop;
    width=Math.min(178,Math.floor(worldWidth/2)-8);
    const tallName=model.current&&textWidth(model.current.username)>Math.floor((worldWidth-50)/2)-12;
    const y=Math.max(kind==='leaderboard'?(tallName?26:20):48,safeTop>0?Math.ceil((safeTop+40)/2):0);
    height=kind==='leaderboard'?146-y:92;
    place(panel,Math.floor((worldWidth/2-width)/2),y,width,height);
    if(art.width!==width)art.width=width;if(art.height!==height)art.height=height;
    place(el('panel-back'),Math.floor((width-34)/2),height+4);
    const {x:fieldX,width:fieldWidth}=fieldGeometry();
    fields.forEach((input,i)=>place(input,fieldX,29+i*10,fieldWidth,8));
    place(el('login-button'),Math.floor((width-94)/2),74);
    place(el('register-button'),Math.floor((width-94)/2)+45,74);
    place(el('logout-button'),Math.floor((width-43)/2),74);
    place(scroll,4,16,width-11,height-28);place(track,width-7,16,5,height-28);
    if(rows.width!==width-11)rows.width=width-11;
    if(rows.height!==50*14){rows.height=50*14;rows.style.height=`${rows.height*2}px`;}
    buttonArt();paintRows();paint();
  }
  function open(next){
    if(!ready)return;
    generation++;clearTimeout(closeTimer);kind=next;message='';busy=false;success=false;
    clearFields();el('login-button').disabled=el('register-button').disabled=false;
    panel.hidden=false;form.hidden=kind!=='account';
    el('logout-button').hidden=kind!=='profile';scroll.hidden=track.hidden=kind!=='leaderboard';
    panel.setAttribute('aria-label',kind==='leaderboard'?'Weekly leaderboard':kind==='profile'?'Account statistics':'Account registration and login');
    if(kind==='leaderboard')scroll.scrollTop=0;
    layout();onChange();
  }
  function close(){
    drag=null;
    returnBoardScroll=null;
    if(!kind)return;
    generation++;clearTimeout(closeTimer);kind=null;panel.hidden=true;busy=false;success=false;
    clearFields();fields.forEach(input=>input.blur());onChange();focusGame();
  }
  function backFromAccount(){
    const previousScroll=returnBoardScroll;returnBoardScroll=null;
    if(previousScroll===null){close();return;}
    fields.forEach(input=>input.blur());
    open('leaderboard');scroll.scrollTop=previousScroll;paint();
  }
  function paint(){
    if(!ready||!kind)return;
    const ctx=art.getContext('2d');ctx.clearRect(0,0,width,height);
    const title=kind==='leaderboard'?'WEEKLY LEADERBOARD':kind==='profile'?model.current?.username??'ACCOUNT':'ACCOUNT';
    if(kind==='profile'&&textWidth(title)>width-10){
      let cut=title.length;while(cut>1&&textWidth(title.slice(0,cut))>width-10)cut--;
      drawPanel(ctx,width,height,title.slice(0,cut));drawText(ctx,title.slice(cut),width/2,14,{align:'center'});
    }else drawPanel(ctx,width,height,title);
    if(kind==='account'){
      const {x:fieldX,width:fieldWidth}=fieldGeometry();
      ['USER','PASS','CONFIRM PASS'].forEach((label,i)=>{
        drawText(ctx,label,width<130?6:13,30+i*10);
        drawUI(ctx,'field',fieldX,29+i*10,fieldWidth,8);
        const input=fields[i],masked=i>0?'*'.repeat(input.value.length):input.value.toUpperCase();
        const caret=input.selectionStart ?? masked.length;
        let start=0;
        while(start<caret&&textWidth(masked.slice(start,caret))>fieldWidth-6)start++;
        ctx.save();ctx.beginPath();ctx.rect(fieldX+1,29+i*10,fieldWidth-2,8);ctx.clip();
        drawText(ctx,masked.slice(start),fieldX+1,30+i*10);
        if(document.activeElement===input&&!success&&Math.floor(Date.now()/500)%2===0){
          const x=fieldX+1+textWidth(masked.slice(start,caret))+(caret>start?1:0);
          drawText(ctx,'_',x,30+i*10);
        }
        ctx.restore();
      });
      // Two short centered lines accommodate validation at the narrowest frame.
      const words=message.split(' '),lines=[''];
      for(const word of words){const last=lines.length-1;if(textWidth((lines[last]+' '+word).trim())>width-10&&lines[last])lines.push(word);else lines[last]=(lines[last]+' '+word).trim();}
      lines.slice(0,2).forEach((line,i)=>drawText(ctx,line,width/2,61+i*7,{align:'center'}));
    }else if(kind==='profile'&&model.current){
      const user=model.current;
      [['HIGH SCORE:',user.highScore],['FLIGHTS:',user.flights],['TOP 10:',user.top10],['TOP 5:',user.top5],['TOP 1:',user.top1]].forEach(([label,value],i)=>{
        drawText(ctx,label,13,23+i*10);drawText(ctx,String(visibleStat(value)),width-(i===4&&user.top1>0?23:13),23+i*10,{align:'right'});
      });
      if(user.top1>0)drawUI(ctx,'platinum',width-18,60);
    }else if(kind==='leaderboard'){
      drawText(ctx,countdown(model.endsAt,Date.now()),width/2,height-9,{align:'center'});
      const thumb=scrollbarGeometry();
      drawUI(ctx,'scroll',width-6,16+thumb.top,4,thumb.height);
    }
  }
  function paintRows(){
    if(!ready||kind!=='leaderboard')return;
    const ctx=rows.getContext('2d');ctx.clearRect(0,0,rows.width,rows.height);ctx.imageSmoothingEnabled=false;
    const ranked=model.ranked(),right=rows.width-2,medalX=right-47,nameWidth=medalX-20;
    boardWeek=model.endsAt;
    for(let i=0;i<50;i++){
      const y=i*14;drawRank(ctx,i+1,13,y+4);
      const entry=ranked[i];if(!entry)continue;
      const highlighted=entry.username.toLowerCase()===model.current?.username.toLowerCase();
      drawText(ctx,fitText(entry.username,nameWidth),17,y+5,{yellow:highlighted});
      if(i<4)drawUI(ctx,['platinum','gold','silver','bronze'][i],medalX,y+1);
      drawNumber(ctx,visibleScore(entry.score),right,y+2,.5,'right',true);
    }
  }
  async function submit(action){
    if(busy||success)return;
    // Resume audio during the button gesture, before credential work awaits.
    unlockAudio();
    busy=true;const token=++generation;el('login-button').disabled=el('register-button').disabled=true;
    try{
      const result=await (action==='login'?model.login(fields[0].value,fields[1].value):model.register(fields[0].value,fields[1].value,fields[2].value));
      if(token!==generation)return;
      message=result||'SUCCESS!';success=!result;
      if(success){onAccountSuccess();fields.forEach(input=>{input.disabled=true;input.blur();});buttonArt();closeTimer=setTimeout(()=>{if(token===generation)backFromAccount();},1000);}
    }catch{if(token===generation)message='PLEASE TRY AGAIN';}
    finally{if(token===generation){busy=false;el('login-button').disabled=el('register-button').disabled=success;paint();onChange();}}
  }
  el('account-button').addEventListener('click',()=>{
    if(kind==='account'||kind==='profile'){backFromAccount();return;}
    returnBoardScroll=kind==='leaderboard'?scroll.scrollTop:null;
    open(model.current?'profile':'account');
  });
  el('ready-back').addEventListener('click',()=>{if(currentScreen==='ready')onHome();});
  el('leaderboard-button').addEventListener('click',onLeaderboard);
  el('panel-back').addEventListener('click',()=>kind==='leaderboard'?onHome():backFromAccount());
  el('logout-button').addEventListener('click',()=>{unlockAudio();model.logout();close();onHome({immediate:true,silent:true});onLogout();});
  el('login-button').addEventListener('click',()=>submit('login'));
  form.addEventListener('submit',event=>{event.preventDefault();return submit('register');});
  fields.forEach(input=>{for(const event of ['input','focus','blur','keyup','click','select'])input.addEventListener(event,()=>{if(!success)message='';paint();});});
  scroll.addEventListener('scroll',paint,{passive:true});
  track.addEventListener('pointerdown',event=>{
    if(event.button!==0||drag||kind!=='leaderboard')return;
    event.preventDefault();
    const thumb=scrollbarGeometry(),bounds=track.getBoundingClientRect();
    if(thumb.range<=0||thumb.travel<=0||bounds.height<=0)return;
    const scale=bounds.height/thumb.viewport,y=(event.clientY-bounds.top)/scale,x=(event.clientX-bounds.left)/scale;
    // Empty-track taps do nothing. Only grabbing the visible thumb starts drag.
    if(x<1||x>=5||y<thumb.top||y>=thumb.top+thumb.height)return;
    drag={id:event.pointerId,y:event.clientY,top:scroll.scrollTop,travel:thumb.travel*scale,range:thumb.range};
    track.setPointerCapture(event.pointerId);
  });
  track.addEventListener('pointermove',event=>{
    if(drag&&event.pointerId===drag.id)scroll.scrollTop=Math.max(0,Math.min(drag.range,drag.top+(event.clientY-drag.y)/drag.travel*drag.range));
  });
  for(const name of ['pointerup','pointercancel','lostpointercapture'])track.addEventListener(name,event=>{if(event.pointerId===drag?.id)drag=null;});
  return {
    model,close,openLeaderboard:()=>{returnBoardScroll=null;open('leaderboard');},get modalActive(){return Boolean(kind);},
    load(){ready=true;layout();},resize:layout,
    sync({loaded,screen,busy:transition,fullscreenAvailable=false}){
      currentScreen=screen;
      const signature=`${loaded}:${screen}:${transition}:${kind}:${model.current?.username}:${fullscreenAvailable}`;
      if(signature===lastSync)return;lastSync=signature;
      el('fullscreen-button').hidden=!loaded||!fullscreenAvailable||screen==='playing'||screen==='hit';
      el('account-button').hidden=!loaded||screen!=='home';el('account-button').disabled=transition||busy||success;
      el('ready-back').hidden=!loaded||screen!=='ready';el('ready-back').disabled=transition;
      el('panel-back').disabled=transition||busy;
      el('leaderboard-button').disabled=transition;buttonArt();
    },
    tick(){
      if(!kind)return;
      const second=Math.floor(Date.now()/1000),blink=Math.floor(Date.now()/500);
      if(second!==lastSecond){lastSecond=second;model.rollover();if(kind==='leaderboard'){if(boardWeek!==model.endsAt)paintRows();paint();}}
      if(kind==='account'&&blink!==lastBlink){lastBlink=blink;paint();}
    },
  };
}
