const results=[];
const $=id=>document.getElementById(id);
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function until(fn,label){for(let i=0;i<150;i++){if(fn())return;await wait(50);}throw new Error(label);}
function check(value,label){if(!value)throw new Error(label);results.push(label);}
function fill(id,value){$(id).value=value;$(id).dispatchEvent(new Event('input',{bubbles:true}));}
function report(error){
  const node=document.createElement('pre');node.id='qa-result';node.style.display='none';
  node.textContent=JSON.stringify({passed:results,error:error?.stack,viewport:[innerWidth,innerHeight],hidden:document.hidden,focus:document.hasFocus(),raf:requestAnimationFrame.toString(),button:[$('account-button').hidden,$('account-button').disabled],opacity:$('game-ui').style.opacity});document.body.append(node);
}
try{
  await until(()=>!$('account-button').hidden&&!$('account-button').disabled,'UI did not load');
  check(!$('rate-button'),'Rate removed');
  const params=new URLSearchParams(location.search),stage=params.get('stage');
  $('account-button').click();
  await until(()=>!$('pixel-window').hidden,'account opens');
  check($('play-controls').hidden,'home controls hidden under account panel');
  const fields=$('pixel-window-art').getContext('2d').getImageData(0,0,$('pixel-window-art').width,$('pixel-window-art').height);
  check(fields.data.some(byte=>byte!==0),'supplied account panel rendered');
  if(stage==='account'){report();}else{
    fill('account-user','Bird Tester');fill('account-pass','demo123');fill('account-confirm','demo123');
    const typed=new KeyboardEvent('keydown',{code:'KeyW',key:'w',bubbles:true,cancelable:true});$('account-user').dispatchEvent(typed);
    check(!typed.defaultPrevented,'form typing is not consumed as flap input');
    $('account-form').requestSubmit();await wait(250);
    check(!$('pixel-window').hidden&&!$('register-button').disabled,'username with spaces is rejected and remains editable');
    const longName=stage==='longname'||stage==='longboard';
    fill('account-user',longName?'WWWWWWWWWWWWWWWWWWWW':'BirdTester');
    $('account-form').requestSubmit();
    await until(()=>$('account-pass').disabled,'registration success state');
    check(!$('pixel-window').hidden,'success stays visible before closing');
    await until(()=>$('pixel-window').hidden,'success did not close');
    check($('account-button').getAttribute('aria-label').includes(longName?'WWWW':'BirdTester'),'username replaces account button');
    check($('account-pass').value==='','password cleared from hidden field');
    const frame=$('game-frame').getBoundingClientRect(),button=$('account-button').getBoundingClientRect();
    check(button.right<=frame.right+1,'username button stays inside frame');
    $('account-button').click();check(!$('logout-button').hidden,'profile opens after registration');
    if(stage==='longname'){report();}else{
      $('panel-back').click();
      $('play-button').click();await until(()=>!$('ready-back').hidden&&!$('ready-back').disabled,'Ready Back did not appear');
      check(!document.fullscreenElement,'Play does not force fullscreen');
      $('ready-back').click();await until(()=>!$('account-button').hidden&&!$('play-button').disabled,'Ready Back did not return home');
      $('play-button').click();await until(()=>!$('ready-back').hidden&&!$('ready-back').disabled,'second Ready');
      $('game').dispatchEvent(new PointerEvent('pointerdown',{button:0,bubbles:true}));
      check($('ready-back').hidden,'Ready Back disappears on first flap');
      await until(()=>!$('play-controls').hidden&&!$('play-button').disabled,'run did not finish');
      $('leaderboard-button').click();
      await until(()=>!$('leaderboard-scroll').hidden&&!$('panel-back').disabled,'leaderboard did not open');
      const scroll=$('leaderboard-scroll');
      const touch=new Event('touchmove',{bubbles:true,cancelable:true});scroll.dispatchEvent(touch);
      check(!touch.defaultPrevented,'leaderboard touch scrolling remains available');
      const outsideTouch=new Event('touchmove',{bubbles:true,cancelable:true});document.body.dispatchEvent(outsideTouch);
      check(outsideTouch.defaultPrevented,'page scrolling remains blocked outside leaderboard');
      check($('leaderboard-rows').height===700,'all fifty rank slots rendered');
      const pixels=$('leaderboard-rows').getContext('2d').getImageData(0,0,$('leaderboard-rows').width,700).data;
      let yellow=false;for(let i=0;i<pixels.length;i+=4)if(pixels[i]===255&&pixels[i+1]===228&&pixels[i+2]===0){yellow=true;break;}
      check(yellow,'logged-in completed run appears in yellow');
      scroll.scrollTop=200;scroll.dispatchEvent(new Event('scroll'));check(scroll.scrollTop>0,'leaderboard scrolls');
      $('panel-back').click();await until(()=>!$('play-button').disabled&&!$('play-controls').hidden,'board Back did not finish');
      $('leaderboard-button').click();await until(()=>!$('leaderboard-scroll').hidden&&!$('panel-back').disabled,'board reopen');
      check(scroll.scrollTop===0,'reopening resets leaderboard scroll');
      check($('pixel-window').getBoundingClientRect().top>=$('account-button').getBoundingClientRect().bottom,'leaderboard clears the username button');
      if(stage==='leaderboard'||stage==='longboard'){report();}else{
        $('panel-back').click();await until(()=>!$('play-button').disabled&&!$('play-controls').hidden,'return home');
        $('account-button').click();$('logout-button').click();check($('pixel-window').hidden,'logout closes profile immediately');
        check($('account-button').getAttribute('aria-label')==='Account','logout restores Account');
        $('account-button').click();fill('account-user','BirdTester');fill('account-pass','demo123');$('login-button').click();
        await until(()=>$('pixel-window').hidden,'login success did not close');
        check($('account-button').getAttribute('aria-label').includes('BirdTester'),'temporary login works');
        report();
      }
    }
  }
}catch(error){report(error);}
