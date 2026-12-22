import { GameAudio } from '/audio.mjs';
const results=[],sounds=[],buttonResizes=[];
const playSound=GameAudio.prototype.play;
GameAudio.prototype.play=function(name,...args){sounds.push(name);return playSound.call(this,name,...args);};
for(const key of ['width','height']){
  const descriptor=Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype,key);
  Object.defineProperty(HTMLCanvasElement.prototype,key,{...descriptor,set(value){if(this.id.endsWith('-art')&&this.parentElement?.tagName==='BUTTON')buttonResizes.push(this.id);descriptor.set.call(this,value);}});
}
const $=id=>document.getElementById(id);
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function until(fn,label){for(let i=0;i<150;i++){if(fn())return;await wait(50);}throw new Error(label);}
function check(value,label){if(!value)throw new Error(label);results.push(label);}
function fill(id,value){$(id).value=value;$(id).dispatchEvent(new Event('input',{bubbles:true}));}
function touchControl(type,node,x,y){
  const event=new Event(type,{bubbles:true,cancelable:true});
  Object.defineProperty(event,'changedTouches',{value:[{identifier:1,clientX:x,clientY:y}]});
  node.dispatchEvent(event);return event;
}
function checkButtonBorder(id){
  const art=$(id),pixels=art.getContext('2d').getImageData(2,art.height-3,1,3).data;
  check([...pixels].join(',')==='253,254,253,255,85,48,0,255,83,48,0,255',id+' preserves the white border and both dark bottom rows');
}
function checkPanelBorder(){
  const art=$('pixel-window-art'),pixels=art.getContext('2d').getImageData(Math.floor(art.width/2),art.height-3,1,3).data;
  check([...pixels].join(',')==='253,254,253,255,85,48,0,255,83,48,0,255','panel preserves the white border and both dark bottom rows');
}
function report(error){
  const node=document.createElement('pre');node.id='qa-result';node.style.display='none';
  node.textContent=JSON.stringify({passed:results,error:error?.stack,viewport:[innerWidth,innerHeight],hidden:document.hidden,focus:document.hasFocus(),raf:requestAnimationFrame.toString(),button:[$('account-button').hidden,$('account-button').disabled],opacity:$('game-ui').style.opacity});document.body.append(node);
}
try{
  await until(()=>!$('account-button').hidden&&!$('account-button').disabled,'UI did not load');
  check(!$('rate-button'),'Rate removed');
  check(!$('fullscreen-button').hidden,'fullscreen sprite is visible on the main menu');
  check($('fullscreen-button-art').width===13&&$('fullscreen-button-art').height===14,'fullscreen uses the exact in-mockup sprite crop');
  const audioProbe=new GameAudio();await audioProbe.ready;
  check(audioProbe.buffers.size===5,'browser decodes all five supplied sounds, including mobile-compatible point WAV');
  await audioProbe.context.close();
  const frameBounds=$('game-frame').getBoundingClientRect();
  let displayScale=Math.min(frameBounds.height/384,frameBounds.width/288);
  if(matchMedia('(pointer: coarse)').matches&&frameBounds.height/frameBounds.width>=1.6)displayScale=Math.max(displayScale,Math.min(frameBounds.height/512,frameBounds.width/256));
  if(new URLSearchParams(location.search).has('coarse'))check($('game').width===Math.round($('game-frame').getBoundingClientRect().width*Math.min(devicePixelRatio,1.5)),'touch display uses reduced-density gameplay canvas without changing UI scale');
  check(Math.abs(Number(getComputedStyle($('game-ui')).zoom)-displayScale)<.001,'UI layout fits narrow portrait screens without a resampled parent transform');
  check(getComputedStyle($('game-ui')).transform==='none','UI canvases avoid secondary transform filtering');
  check(getComputedStyle($('game')).imageRendering==='crisp-edges','game sprites use crisp fractional scaling');
  for(const id of ['ready-back-art','panel-back-art','account-button-art','login-button-art','register-button-art','logout-button-art'])checkButtonBorder(id);
  const params=new URLSearchParams(location.search),stage=params.get('stage');
  const selection=document.getSelection(),range=document.createRange();range.selectNodeContents(document.body);selection.addRange(range);
  document.dispatchEvent(new Event('selectionchange'));check(selection.rangeCount===0,'stray page selection clears outside account fields');
  const accountBounds=$('account-button').getBoundingClientRect(),touchX=accountBounds.left+5,touchY=accountBounds.top+5;
  check(!touchControl('touchstart',$('account-button'),touchX,touchY).defaultPrevented,'sprite buttons retain the browser native tap/click behavior');
  touchControl('touchend',$('account-button'),touchX,touchY);
  $('account-button').click();
  await until(()=>!$('pixel-window').hidden,'account opens');
  check($('play-controls').hidden,'home controls hidden under account panel');
  check(!touchControl('touchstart',$('account-user'),touchX,touchY).defaultPrevented,'account inputs retain native keyboard focus');
  checkPanelBorder();
  const fields=$('pixel-window-art').getContext('2d').getImageData(0,0,$('pixel-window-art').width,$('pixel-window-art').height);
  check(fields.data.some(byte=>byte!==0),'supplied account panel rendered');
  $('account-button').click();check($('pixel-window').hidden,'Account toggles its registration panel closed');
  $('account-button').click();check(!$('account-form').hidden,'Account reopens registration');
  if(stage==='account'){report();}else{
    fill('account-user','Bird Tester');fill('account-pass','Demo123');fill('account-confirm','Demo123');
    const typed=new KeyboardEvent('keydown',{code:'KeyW',key:'w',bubbles:true,cancelable:true});$('account-user').dispatchEvent(typed);
    check(!typed.defaultPrevented,'form typing is not consumed as flap input');
    $('account-form').requestSubmit();await wait(250);
    check(!$('pixel-window').hidden&&!$('register-button').disabled,'username with spaces is rejected and remains editable');
    check(!sounds.includes('point'),'invalid registration is silent');
    const longName=stage==='longname'||stage==='longboard';
    fill('account-user',longName?'WWWWWWWWWWWWWWWWWWWW':'BirdTester');
    $('account-form').requestSubmit();
    await until(()=>$('account-pass').disabled,'registration success state');
    check(sounds.filter(name=>name==='point').length===1,'registration plays point exactly once');
    check(!$('pixel-window').hidden,'success stays visible before closing');
    await until(()=>$('pixel-window').hidden,'success did not close');
    check($('account-button').getAttribute('aria-label').includes(longName?'WWWW':'BirdTester'),'username replaces account button');
    checkButtonBorder('account-button-art');
    check($('account-pass').value==='','password cleared from hidden field');
    const frame=$('game-frame').getBoundingClientRect(),button=$('account-button').getBoundingClientRect();
    check(button.right<=frame.right+1,'username button stays inside frame');
    check(button.right<=$('fullscreen-button').getBoundingClientRect().left,'long username leaves room for fullscreen');
    $('account-button').click();check(!$('logout-button').hidden,'profile opens after registration');
    if(stage==='longname'){report();}else{
      $('panel-back').click();
      const buttonSurfaces=buttonResizes.length;
      for(let cycle=0;cycle<3;cycle++){
        $('play-button').click();await until(()=>!$('ready-back').hidden&&!$('ready-back').disabled,'navigation Ready');
        $('ready-back').click();await until(()=>!$('account-button').hidden&&!$('play-button').disabled,'navigation home');
      }
      check(buttonResizes.length===buttonSurfaces,'repeated menu navigation reuses button canvas surfaces');
      $('play-button').click();await until(()=>!$('ready-back').hidden&&!$('ready-back').disabled,'Ready Back did not appear');
      check(!document.fullscreenElement,'Play does not force fullscreen');
      $('ready-back').click();await until(()=>!$('account-button').hidden&&!$('play-button').disabled,'Ready Back did not return home');
      $('play-button').click();await until(()=>!$('ready-back').hidden&&!$('ready-back').disabled,'second Ready');
      $('game').dispatchEvent(new PointerEvent('pointerdown',{button:0,bubbles:true}));
      check($('ready-back').hidden,'Ready Back disappears on first flap');
      check($('fullscreen-button').hidden,'fullscreen sprite disappears during a flight');
      await until(()=>!$('play-controls').hidden&&!$('play-button').disabled,'run did not finish');
      $('leaderboard-button').click();
      await until(()=>!$('leaderboard-scroll').hidden&&!$('panel-back').disabled,'leaderboard did not open');
      const scroll=$('leaderboard-scroll');
      check(!touchControl('touchstart',scroll,10,10).defaultPrevented,'leaderboard keeps native touch scrolling at touchstart');
      checkPanelBorder();
      const panelArt=$('pixel-window-art'),panelContext=panelArt.getContext('2d'),thumbX=panelArt.width-6;
      const cap=[...panelContext.getImageData(thumbX,17,4,1).data];
      check(cap.slice(4,12).join(',')==='244,152,87,255,244,152,87,255','short scrollbar keeps its original raised center pixels at the top');
      check(cap.slice(0,4).join(',')==='232,97,1,255'&&cap.slice(12).join(',')==='232,97,1,255','scrollbar top corners retain their original inset');
      check([...panelContext.getImageData(thumbX+1,30,1,1).data].join(',')==='244,152,87,255','short scrollbar also preserves its bottom tip');
      const track=$('leaderboard-track'),trackBounds=track.getBoundingClientRect();
      track.dispatchEvent(new PointerEvent('pointerdown',{pointerId:7,button:0,bubbles:true,cancelable:true,clientX:trackBounds.left+trackBounds.width/2,clientY:trackBounds.bottom-2}));
      track.dispatchEvent(new PointerEvent('pointermove',{pointerId:7,bubbles:true,clientY:trackBounds.top+40}));
      check(scroll.scrollTop===0,'tapping or moving on empty scrollbar track cannot jump the leaderboard');
      const touch=new Event('touchmove',{bubbles:true,cancelable:true});scroll.dispatchEvent(touch);
      check(!touch.defaultPrevented,'leaderboard touch scrolling remains available');
      const outsideTouch=new Event('touchmove',{bubbles:true,cancelable:true});document.body.dispatchEvent(outsideTouch);
      check(outsideTouch.defaultPrevented,'page scrolling remains blocked outside leaderboard');
      check($('leaderboard-rows').height===700,'all fifty rank slots rendered');
      const pixels=$('leaderboard-rows').getContext('2d').getImageData(0,0,$('leaderboard-rows').width,700).data;
      let yellow=false;for(let i=0;i<pixels.length;i+=4)if(pixels[i]===255&&pixels[i+1]===228&&pixels[i+2]===0){yellow=true;break;}
      check(yellow,'logged-in completed run appears in yellow');
      scroll.scrollTop=200;scroll.dispatchEvent(new Event('scroll'));check(scroll.scrollTop>0,'leaderboard scrolls');
      const boardScroll=scroll.scrollTop,beforeAccount=sounds.length;
      $('account-button').click();check(!$('logout-button').hidden,'Account opens the profile from the leaderboard');
      $('panel-back').click();check(!scroll.hidden&&$('play-controls').hidden&&$('game-ui').style.opacity==='1','account Back restores leaderboard immediately without fading');
      check(scroll.scrollTop===boardScroll,'account Back preserves leaderboard position');
      $('account-button').click();$('account-button').click();
      check(!scroll.hidden&&scroll.scrollTop===boardScroll,'Account toggles directly back to the leaderboard');
      check(sounds.length===beforeAccount,'leaderboard account detours have no transition sound');
      $('panel-back').click();await until(()=>!$('play-button').disabled&&!$('play-controls').hidden,'board Back did not finish');
      $('leaderboard-button').click();await until(()=>!$('leaderboard-scroll').hidden&&!$('panel-back').disabled,'board reopen');
      check(scroll.scrollTop===0,'reopening resets leaderboard scroll');
      check($('pixel-window').getBoundingClientRect().top>=$('account-button').getBoundingClientRect().bottom,'leaderboard clears the username button');
      if(stage==='leaderboard'||stage==='longboard'){report();}else{
        $('panel-back').click();await until(()=>!$('play-button').disabled&&!$('play-controls').hidden,'return home');
        const beforeLogout=sounds.length;
        $('account-button').click();$('logout-button').click();check($('pixel-window').hidden,'logout closes profile immediately');
        check(sounds.slice(beforeLogout).join(',')==='die','logout plays die without swoosh');
        check($('account-button').getAttribute('aria-label')==='Account','logout restores Account');
        const beforeLogin=sounds.length;
        $('account-button').click();fill('account-user','bIrDtEsTeR');fill('account-pass','demo123');$('login-button').click();await wait(250);
        check(!$('pixel-window').hidden&&!$('login-button').disabled&&$('account-button').getAttribute('aria-label')==='Account','wrong password capitalization is rejected');
        check(sounds.length===beforeLogin,'invalid login is silent');
        fill('account-pass','Demo123');$('login-button').click();
        await until(()=>$('pixel-window').hidden,'login success did not close');
        check(sounds.slice(beforeLogin).join(',')==='point','successful login plays point exactly once');
        check($('account-button').getAttribute('aria-label').includes('BirdTester'),'mixed-case username logs into the original account');
        report();
      }
    }
  }
}catch(error){report(error);}
