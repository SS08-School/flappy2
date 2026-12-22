import { Game, METRICS, PHYSICS, viewportLayout } from './engine.mjs';
import { SPRITES, loadAssets, drawSprite, drawBird, drawBackground, drawGround, drawPipe, drawNumber } from './assets.mjs';
import { TRANSITION_TIMING as TIMING, resultPresentation, transitionEase } from './transitions.mjs';
import { flapAngle, impactPresentation, wingPose, idleBob } from './bird-presentation.mjs';
import { GameAudio, DEATH_SOUND_DELAY } from './audio.mjs';
import { MedalGlimmer } from './medal-presentation.mjs';
import { pipePose, pipeShaftLength, pipeBounds } from './difficulty.mjs';
import { createChunkPrefetch } from './chunk-prefetch.mjs';
import { loadUIAssets } from './ui-art.mjs';
import { createGameUI } from './game-ui.mjs';

const $ = id => document.getElementById(id);
// Let supporting browsers present the game canvas without an extra compositor
// queue, including after its surface is recreated by a fullscreen resize.
const canvas = $('game'), ctx = canvas.getContext('2d', { alpha: false, desynchronized: true }), ui = $('game-ui');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
// Keep high-density phones from rasterizing millions of redundant pixels on
// every refresh. This changes backing resolution only, never scale or physics.
const coarsePointer = matchMedia('(pointer: coarse)').matches;
const renderDpr = () => Math.min(devicePixelRatio || 1, coarsePointer ? 1.5 : 3);
let backgroundCache = null, backgroundKey = '';
let screen = 'home', loaded = false, view, night = false, pageFocused = document.hasFocus?.() ?? true;
const suspended = () => document.hidden || !pageFocused;
// Browsers can stop RAF entirely in another tab. Reconcile that elapsed time
// before accepting input on return; focus loss must never act as a game pause.
let backgrounded = suspended(), backgroundTimer = null;
const randomBird = () => ['yellow', 'blue', 'red'][Math.floor(Math.random() * 3)];
const menuBird = randomBird();
let runBird = menuBird;
let clock = 0, previous = performance.now(), landDistance = 0;
const RENDER_INTERVAL = 1000 / 240;
const FRAME_TOLERANCE = .25; // Avoid missing a refresh over sub-millisecond timestamp jitter.
let nextFrameAt = previous + RENDER_INTERVAL;
let guestBest = 0, previousBest = 0, finalScore = 0, newBest = false;
let scene = { phase: reducedMotion ? 'idle' : 'in', elapsed: 0 }, sceneBlack = reducedMotion ? 0 : 1;
let readyAge = 0, readyExitAge = null, flapElapsed = Infinity;
let pendingReadyFlap = false;
let fullscreenPending = false, nativeFullscreenFallback = false;
let birdTilt = 0, lastWing = 0, impact = null;
const audio = new GameAudio();
let glimmer = new MedalGlimmer();
let gameUI = null;

try {
  // Testing mode is page-only, including the crash-screen BEST. Remove the
  // game's older device-wide records instead of importing them into new users.
  localStorage.removeItem('flappy-best');
  localStorage.removeItem('flabby-guest');
} catch {}
const sessionBest=()=>gameUI?.model.current?.highScore??guestBest;

const game = new Game({ chunkPrefetch:createChunkPrefetch(), onEvent(type, data) {
  if (type === 'flap') audio.play('wing');
  if (type === 'hit') {
    audio.play('hit');
    // Ground-only crashes have no subsequent falling whistle.
    if (game.bird.y + game.bird.radius < game.ground) audio.play('die', DEATH_SOUND_DELAY);
    impact = captureImpact();
    previousBest = sessionBest(); finalScore = game.score; screen = 'hit'; updateControls();
  }
  if (type === 'score') {
    audio.play('point');
    canvas.setAttribute('aria-label', `Score ${data.score}. Tap, Space, W, or Up to flap.`);
  }
  if (type === 'over') {
    if (!impact) { impact = captureImpact(); previousBest = sessionBest(); }
    screen = 'over'; finalScore = data.score; newBest = finalScore > previousBest;
    // Guest runs share a BEST only for this document's lifetime. Menu visits,
    // replay and account switches must not clear it or copy it into an account.
    if(!gameUI?.model.current)guestBest=Math.max(guestBest,finalScore);
    gameUI?.model.finishFlight(finalScore);
    updateControls();
  }
} });

function captureImpact() {
  // A collision may occur between renders or while a late flap commits its
  // pending old motion. Retain the incoming downward pose in either case.
  const incomingAngle = flapAngle(flapElapsed, game.bird.vy);
  const startingAngle = birdTilt > Math.PI / 4 ? Math.max(birdTilt, incomingAngle) : incomingAngle;
  return { elapsed: 0, startingAngle, wing: lastWing, headerSound: false, panelSound: false };
}

function resultState() { return resultPresentation(impact?.elapsed ?? 0, finalScore, reducedMotion); }
function fitUIClip(){
  if(!view)return;
  // Ready Back can sit in the mobile ground. Keep the original foreground
  // clipping for the other screens so their button shadows remain unchanged.
  const clip=coarsePointer&&screen==='ready'?'none':`inset(0px 0px ${view.groundHeight}px 0px)`;
  if(ui.style.clipPath!==clip)ui.style.clipPath=clip;
}
function updateControls() {
  fitUIClip();
  const result = resultState();
  const showReplay = screen === 'over' && result.finished;
  const controls=$('play-controls'),play=$('play-button');
  const hidden=Boolean(!loaded || gameUI?.modalActive || !(screen === 'home' || showReplay));
  const disabled=scene.phase !== 'idle' || (screen === 'over' && result.replayOpacity === 0);
  const opacity=String(screen === 'over' ? result.replayOpacity : 1);
  if(controls.hidden!==hidden)controls.hidden=hidden;
  if(play.disabled!==disabled)play.disabled=disabled;
  if(controls.style.opacity!==opacity)controls.style.opacity=opacity;
  const flash = impact ? impactPresentation(impact.elapsed, impact.startingAngle, reducedMotion).flash : 0;
  const uiOpacity=String((1 - sceneBlack) * (1 - flash));
  if(ui.style.opacity!==uiOpacity)ui.style.opacity=uiOpacity;
  if(coarsePointer){
    // iOS may paint the area beyond the canvas from the page background. Match
    // the canvas's white hit flash and black scene fade there, too. Only write
    // when the color changes; ordinary gameplay taps do not repaint page CSS.
    const sand=[222,216,149].map(c=>Math.round((c+(255-c)*flash)*(1-sceneBlack)));
    const color=`rgb(${sand.join(',')})`,style=document.documentElement.style;
    if(style.getPropertyValue('--ground-fill')!==color)style.setProperty('--ground-fill',color);
  }
  const fullscreenActive=Boolean(document.fullscreenElement||document.webkitFullscreenElement);
  const fullscreenAvailable=fullscreenActive?Boolean(document.exitFullscreen||document.webkitExitFullscreen)
    :document.fullscreenEnabled!==false&&Boolean(document.documentElement.requestFullscreen||document.documentElement.webkitRequestFullscreen);
  gameUI?.sync({loaded,screen,busy:scene.phase!=='idle',fullscreenAvailable});
}
function paintControls() {
  if (!loaded) return;
  document.querySelectorAll('[data-sprite]').forEach(c => {
    const sprite = SPRITES[c.dataset.sprite]; c.width = sprite.width; c.height = sprite.height;
    drawSprite(c.getContext('2d'), c.dataset.sprite, 0, 0);
  });
}
function resize() {
  const rect = $('game-frame').getBoundingClientRect(), next = viewportLayout(rect.width, rect.height,{uncapped:coarsePointer});
  const safeTop=Math.max(0,$('safe-top-probe').getBoundingClientRect().height);
  const scoreTop=scale=>safeTop>0?Math.max(18,Math.ceil((safeTop+8)/scale/2)*2):18;
  if (view && view.frameWidth === rect.width && view.frameHeight === rect.height && view.dpr === renderDpr()) {
    // Notch/status-bar changes can occur without resizing the viewport. Update
    // the HUD only; do not recreate the canvas or touch the simulation clock.
    view.scoreY=scoreTop(view.scale);gameUI?.resize(view.width,view.sceneHeight-view.groundHeight,safeTop/view.scale);return;
  }
  // One scale for every sprite. Portrait framing enlarges the complete scene,
  // rather than giving the bird, tutorial and buttons separate display scales.
  view = { ...next,scoreY:scoreTop(next.scale),dpr: renderDpr(), frameWidth: rect.width, frameHeight: rect.height };
  canvas.width = Math.round(view.pixelsWide * view.dpr); canvas.height = Math.round(view.pixelsHigh * view.dpr);
  game.resize(view.width, view.height,view.sceneHeight,view.groundHeight);
  ui.style.width = `${view.width}px`; ui.style.height = `${view.sceneHeight}px`;
  // Scale UI layout before rasterization. A transformed parent resamples its
  // already-painted child canvases and softens their pixel edges.
  ui.style.setProperty('--ui-scale', String(view.scale));
  // UI shadows sit behind the foreground ground strip, as in the reference.
  const hudGround=view.sceneHeight-view.groundHeight;
  fitUIClip();
  ui.style.setProperty('--buttons-y', `${coarsePointer?Math.floor((hudGround-78)/2)*2:hudGround-60}px`);
  ui.style.setProperty('--buttons-gap', `${Math.max(8,Math.min(16,view.width-232))}px`);
  ui.style.setProperty('--ready-back-y', `${coarsePointer?Math.floor((view.sceneHeight-32)/2)*2:hudGround-36}px`);
  gameUI?.resize(view.width,hudGround,safeTop/view.scale);
  paintControls();
  // Fullscreen/F11 and monitor changes can stall callbacks while the browser
  // replaces the canvas surface. Neither that stall nor the old frame deadline
  // should carry into the first input on the resized surface.
  if (!document.hidden) pageFocused = document.hasFocus?.() ?? pageFocused;
  resetFrameTiming();
}
gameUI=createGameUI({onChange:updateControls,onHome:returnHome,onLeaderboard:prepareLeaderboard,focusGame:()=>canvas.focus({preventScroll:true}),unlockAudio:()=>audio.unlock(),onAccountSuccess:()=>audio.play('point'),onLogout:()=>{audio.stop();audio.play('die');}});
const displayObserver=new ResizeObserver(resize);
displayObserver.observe($('game-frame'));displayObserver.observe($('safe-top-probe'));
resize();

function showReady() {
  gameUI.close();
  game.reset(); screen = 'ready';
  runBird = randomBird(); night = Math.random() >= .5;
  readyAge = 0; readyExitAge = null; flapElapsed = Infinity; birdTilt = 0; impact = null;
  glimmer = new MedalGlimmer();
  updateControls(); canvas.focus({ preventScroll: true });
}
function showHome() {
  gameUI.close();game.reset();screen='home';night=false;impact=null;
  pendingReadyFlap=false;readyExitAge=null;flapElapsed=Infinity;birdTilt=0;
  updateControls();canvas.focus({preventScroll:true});
}
function returnHome({immediate=false,silent=false}={}) {
  if(!loaded||scene.phase!=='idle')return;
  if(!silent){audio.unlock();audio.stop();audio.play('swoosh');}
  if(immediate||reducedMotion){showHome();return;}
  scene={phase:'out',elapsed:0,destination:'home'};updateControls();
}
function prepareLeaderboard() {
  if(!loaded||scene.phase!=='idle'||!['home','over'].includes(screen)||gameUI.modalActive)return;
  if(screen==='over'&&!resultState().finished)return;
  audio.unlock();audio.stop();audio.play('swoosh');
  if(reducedMotion){showHome();gameUI.openLeaderboard();return;}
  scene={phase:'out',elapsed:0,destination:'leaderboard'};updateControls();
}
function prepareRun() {
  recoverInputFocus();
  advance(performance.now());
  if (!loaded || gameUI.modalActive || scene.phase !== 'idle' || !['home', 'over'].includes(screen)) return;
  if (screen === 'over' && !resultState().finished) return;
  audio.unlock(); audio.stop(); audio.play('swoosh');
  if (reducedMotion) { showReady(); return; }
  scene = { phase: 'out', elapsed: 0 }; updateControls();
}
function flap(inputTime) {
  if(document.hidden)return;
  recoverInputFocus();
  if (!loaded) { audio.unlock(); initializeAssets(); return; }
  const now=performance.now();
  // A busy frame can deliver an event after its physical press. Apply the
  // impulse at that timestamp, not after simulating the queue delay as a fall.
  // Old/foreign-clock timestamps must never rewind committed simulation.
  const at=Number.isFinite(inputTime)&&inputTime>=0&&inputTime<=now?Math.max(previous,inputTime):now;
  advance(at);
  if (scene.phase !== 'idle') {
    // Retain a tap during the ready-screen fade instead of silently losing it.
    if (screen === 'ready' || (scene.phase === 'out'&&!scene.destination)) pendingReadyFlap = true;
    return;
  }
  audio.unlock();
  applyFlap();
}
function applyFlap() {
  if (screen === 'ready') {
    const bob = reducedMotion ? 0 : idleBob(clock);
    game.start(); game.bird.y += bob;
    gameUI.model.startFlight();
    screen = 'playing'; flapElapsed = 0; readyExitAge = 0; updateControls();
  } else if (game.state === 'playing') { game.flap(); if(game.state === 'playing') flapElapsed = 0; }
}
function recoverInputFocus() {
  // A click that restores browser focus can arrive before the focus event.
  if (!document.hidden && !pageFocused) {
    updatePageActivity(true);
  }
}
function resetFrameTiming() {
  if(backgrounded)advance(performance.now());
  backgrounded=suspended();scheduleBackground();
  previous = performance.now(); nextFrameAt = previous + RENDER_INTERVAL;
}
function toggleFullscreen(event,fromButton=false) {
  const root=document.documentElement,exiting=Boolean(document.fullscreenElement||document.webkitFullscreenElement);
  const enter=root.requestFullscreen||root.webkitRequestFullscreen,exit=document.exitFullscreen||document.webkitExitFullscreen;
  // Keep the browser's normal F11 behavior when the API is unavailable or a
  // previous request was rejected. The sprite is an explicit user gesture too.
  if((nativeFullscreenFallback&&!fromButton)||(!exiting&&(document.fullscreenEnabled===false||!enter))||(exiting&&!exit))return;
  event.preventDefault();
  if(event.repeat||fullscreenPending)return;
  fullscreenPending=true;
  const failed=()=>{nativeFullscreenFallback=true;};
  try{
    const request=exiting?exit.call(document):enter.call(root,{navigationUI:'hide'});
    Promise.resolve(request).catch(failed).finally(()=>{fullscreenPending=false;});
  }catch{failed();fullscreenPending=false;}
}
$('play-button').addEventListener('click', prepareRun);
$('fullscreen-button').addEventListener('click',event=>toggleFullscreen(event,true));
document.addEventListener('pointerdown', event => {
  clearPageSelection();
  if(event.target.closest('[data-ui-control="fullscreen"]'))return;
  if(gameUI.modalActive||(game.state!=='playing'&&event.target.closest('[data-ui-control]')))return;
  if (event.button !== 0 || (event.target.closest('button')&&screen!=='ready'&&game.state!=='playing')) return;
  event.preventDefault(); flap(event.timeStamp);
}, { capture: true, passive: false });
document.addEventListener('keydown', event => {
  if((event.code==='F11'||event.key==='F11')&&!event.altKey&&!event.ctrlKey&&!event.metaKey&&!event.shiftKey){toggleFullscreen(event);return;}
  if(event.code==='Tab'){event.preventDefault();return;}
  if(gameUI.modalActive||(game.state!=='playing'&&event.target.closest('[data-ui-control]')))return;
  // Escape deliberately has no game action.
  if ((['Space', 'ArrowUp', 'KeyW', 'Enter'].includes(event.code) || [' ', 'ArrowUp', 'w', 'W', 'Enter'].includes(event.key)) && (!event.target.closest('button')||screen==='ready'||game.state==='playing')) {
    event.preventDefault(); if (!event.repeat) flap(event.timeStamp);
  }
}, { capture: true });

document.addEventListener('visibilitychange', () => {
  updatePageActivity();
});
function clearPageSelection(){
  // Keep native caret/keyboard editing inside the account fields only.
  if(document.activeElement?.closest?.('.pixel-input'))return;
  const selection=document.getSelection?.();
  if(selection?.rangeCount)selection.removeAllRanges();
}
document.addEventListener('selectionchange',clearPageSelection);
// Cancel native long presses on the game surface only. Buttons must retain
// their trusted browser click (including fullscreen and form submission).
document.addEventListener('touchstart',event=>{
  if(event.target?.closest?.('.pixel-input'))return;
  if(event.target?.closest?.('button')){clearPageSelection();return;}
  if(gameUI.modalActive&&event.target?.closest?.('#leaderboard-scroll'))return;
  event.preventDefault();clearPageSelection();
},{capture:true,passive:false});
for(const type of ['selectstart','dragstart','contextmenu','dblclick','gesturestart','gesturechange','gestureend','touchmove']){
  document.addEventListener(type,event=>{
    if(type==='touchmove'&&gameUI.modalActive&&event.target?.closest?.('#leaderboard-scroll'))return;
    if(type==='selectstart'&&event.target?.closest?.('.pixel-input'))return;
    event.preventDefault();
  },{capture:true,passive:false});
}
window.addEventListener('blur', () => {
  updatePageActivity(false);
});
window.addEventListener('focus', () => {
  updatePageActivity(true);
});
function fullscreenChanged() {
  const active=Boolean(document.fullscreenElement||document.webkitFullscreenElement);
  $('fullscreen-button').setAttribute('aria-label',active?'Exit fullscreen':'Enter fullscreen');
  if(active)canvas.focus({preventScroll:true});
  resize();
  // The fullscreen event may arrive after ResizeObserver, or without a size
  // change at all. Also handle a focus event swallowed by the browser switch.
  if (!document.hidden) pageFocused = document.hasFocus?.() ?? pageFocused;
  resetFrameTiming();
}
document.addEventListener('fullscreenchange',fullscreenChanged);
document.addEventListener('webkitfullscreenchange',fullscreenChanged);
window.addEventListener('orientationchange', resize);

function scheduleBackground(){
  if(backgroundTimer!==null){clearTimeout(backgroundTimer);backgroundTimer=null;}
  if(!backgrounded||(!['playing','falling'].includes(game.state)&&!pendingReadyFlap))return;
  backgroundTimer=setTimeout(()=>{backgroundTimer=null;advance(performance.now());scheduleBackground();},50);
}
function updatePageActivity(focused=pageFocused){
  // Finish the old interval before changing the activity flag. This also
  // handles browsers that throttle timers or freeze a background page.
  advance(performance.now());
  pageFocused=focused;backgrounded=suspended();scheduleBackground();
  nextFrameAt=performance.now();
}

function advanceScene(dt) {
  while (scene.phase !== 'idle' && dt > 0) {
    const duration = scene.phase === 'out' ? TIMING.sceneOut : scene.phase === 'hold' ? TIMING.sceneHold : TIMING.sceneIn;
    const step = Math.min(dt, duration - scene.elapsed); scene.elapsed += step; dt -= step;
    if (scene.elapsed + 1e-9 < duration) break;
    if (scene.phase === 'out') {
      const destination=scene.destination;
      if(destination){showHome();if(destination==='leaderboard')gameUI.openLeaderboard();}
      else showReady();
      scene = { phase: 'hold', elapsed: 0 };
    }
    else if (scene.phase === 'hold') scene = { phase: 'in', elapsed: 0 };
    else scene = { phase: 'idle', elapsed: 0 };
  }
  sceneBlack = scene.phase === 'idle' ? 0 : scene.phase === 'hold' ? 1 : scene.phase === 'out' ? transitionEase(scene.elapsed / TIMING.sceneOut) : 1 - transitionEase(scene.elapsed / TIMING.sceneIn);
}
function renderResults(xOffset, yOffset) {
  const result = resultState();
  if (result.headerOpacity > 0) {
    ctx.save(); ctx.globalAlpha = result.headerOpacity;
    drawSprite(ctx, 'over', xOffset + 42, yOffset + 68 + result.headerY); ctx.restore();
  }
  if (!result.cardVisible) return;
  ctx.save(); ctx.translate(xOffset, yOffset + result.cardY);
  drawSprite(ctx, 'scorePanel', 25, 130);
  drawNumber(ctx, result.displayScore, 236, 165, 1, 'right', true);
  drawNumber(ctx, Math.max(previousBest, result.displayScore), 236, 207, 1, 'right', true);
  if (result.finished && newBest) drawSprite(ctx, 'new', 166, 189);
  const medal = finalScore >= 40 ? 'platinum' : finalScore >= 30 ? 'gold' : finalScore >= 20 ? 'silver' : finalScore >= 10 ? 'bronze' : null;
  if (medal && result.medalOpacity > 0) {
    ctx.save(); ctx.globalAlpha = result.medalOpacity;
    drawSprite(ctx, medal, 57 + 22 * (1 - result.medalScale), 174 + 22 * (1 - result.medalScale), result.medalScale);
    if (!reducedMotion && result.finished) {
      const sparkle = glimmer.sample(impact.elapsed - result.finishedAt);
      drawSprite(ctx, sparkle.sprite, 57 + sparkle.x, 174 + sparkle.y);
    }
    ctx.restore();
  }
  ctx.restore();
}
function advance(time) {
  const elapsed = Math.max(0, (time - previous) / 1000);
  if (elapsed === 0) return;
  previous = time;
  if(!backgrounded){advanceStep(Math.min(elapsed,.1),elapsed);return;}
  let remaining=elapsed;
  while(remaining>1e-9){
    const active=['playing','falling'].includes(game.state)||pendingReadyFlap;
    const step=active?Math.min(remaining,.1):remaining;
    advanceStep(Math.min(step,.1),step);remaining-=step;
  }
}
function advanceStep(dt,elapsed) {
  advanceScene(elapsed);
  if (scene.phase !== 'hold') readyAge += elapsed;
  if (readyExitAge !== null) readyExitAge += elapsed;
  flapElapsed += dt; clock += dt;
  if (impact) impact.elapsed += elapsed;
  game.update(dt);
  if (impact) {
    for (const [flag, delay] of [['headerSound', TIMING.headerDelay], ['panelSound', TIMING.panelDelay]]) {
      if (!impact[flag] && impact.elapsed >= delay) {
        impact[flag] = true;
        // Do not replay missed sounds after a background-tab pause.
        if (impact.elapsed - delay < .15) audio.play('swoosh');
      }
    }
  }
  if (!impact) landDistance += game.speed * dt;
  if (pendingReadyFlap && scene.phase === 'idle' && screen === 'ready') {
    pendingReadyFlap = false; applyFlap();
  }
}
function frame() {
  // A queued RAF timestamp can precede a just-handled input or focus event.
  // Sample the clock now so the first available frame shows the new flap.
  const time=performance.now();
  requestAnimationFrame(frame);
  // Simulation and input timing do not wait for the render limiter.
  advance(time);
  if (suspended()) { nextFrameAt = time + RENDER_INTERVAL; return; }
  if (time + FRAME_TOLERANCE < nextFrameAt) return;
  // Retain the 240 FPS budget without making tiny clock jitter skip a refresh.
  nextFrameAt += (Math.floor((time - nextFrameAt + FRAME_TOLERANCE) / RENDER_INTERVAL) + 1) * RENDER_INTERVAL;
  updateControls();
  gameUI.tick();
  const factor = view.scale * view.dpr;
  // Keep nearest-neighbor sampling in the same phase while a pipe moves.
  // Rounding native pixels would stutter at high refresh rates; round only
  // the final device-pixel translation, leaving physics and timing untouched.
  const pipePixel = value => Math.round(value * factor) / factor;
  ctx.setTransform(factor, 0, 0, factor, 0, 0); ctx.imageSmoothingEnabled = false;
  const width = game.width, ground = game.ground, ox = (width - METRICS.width) / 2, oy = game.cameraY;
  const sceneGround=view.sceneHeight-view.groundHeight,cameraOrigin=pipePixel(game.cameraY);
  const dark=screen!=='home'&&night;
  // The skyline never moves. Rasterize it once per size/day change instead of
  // repeatedly scaling overlapping atlas crops on every mobile refresh.
  if(loaded&&coarsePointer&&typeof OffscreenCanvas==='function'){
    const key=`${canvas.width}:${canvas.height}:${view.scale}:${dark}`;
    if(key!==backgroundKey){
      backgroundCache ||= new OffscreenCanvas(canvas.width,canvas.height);
      backgroundCache.width=canvas.width;backgroundCache.height=canvas.height;
      const backdrop=backgroundCache.getContext('2d',{alpha:false});
      backdrop.setTransform(factor,0,0,factor,0,0);backdrop.imageSmoothingEnabled=false;
      drawBackground(backdrop,width,view.sceneHeight,sceneGround,dark);backgroundKey=key;
    }
    ctx.drawImage(backgroundCache,0,0,canvas.width,canvas.height,0,0,width,view.sceneHeight);
  }else drawBackground(ctx,width,view.sceneHeight,sceneGround,dark);
  ctx.save();ctx.translate(0,cameraOrigin);
  const pose = game.presentation();
  const upperOverlays=[];
  const drawLevel3Post=(pipe,post,up)=>{
    if(up&&pipe.noTop)return;
    const length=pipeShaftLength(pipe,ground,up,game.ceiling);
    ctx.save();ctx.translate(pipePixel(pipe.x+pose.pipeOffset+pipe.width/2+post.x),pipePixel(post.y));ctx.rotate(post.angle);
    drawPipe(ctx,-pipe.width/2,up?-length:0,pipe.width,length,up);ctx.restore();
  };
  for (const pipe of game.pipes) {
    const shape = pipe.level === 3 ? pipePose(pipe,pose.pipeOffset) : null;
    const bounds = pipe.level === 3 ? pipeBounds(pipe, ground, pose.pipeOffset,shape,game.ceiling)
      : { minX: pipe.x + pose.pipeOffset, maxX: pipe.x + pose.pipeOffset + pipe.width };
    if (bounds.maxX < 0 || bounds.minX > width) continue;
    if (pipe.level === 3) {
      for (const [post, up] of [[shape.top, true], [shape.bottom, false]]) {
        if(up&&pipe.allowRoofOverlap&&post.angle<0)upperOverlays.push([pipe,post]);
        else drawLevel3Post(pipe,post,up);
      }
      continue;
    }
    const pipeX=pipePixel(pipe.x+pose.pipeOffset);
    const center=game.pipeCenter(pipe,game.state==='playing'?Math.max(0,Math.min(PHYSICS.step,game.accumulator)):0);
    if(pipe.level===2){
      // Move complete, fixed-size atlas crops. Resizing a fractional source
      // rectangle every frame changed its sampling phase and made these slow
      // vertical movements shimmer. The excess shaft stays behind the ground
      // or above the viewport, while both caps share one device-pixel offset.
      ctx.save();ctx.translate(pipeX,pipePixel(center-pipe.gap/2));
      const topLength=Math.max(SPRITES.pipeTop.height,Math.ceil(pipe.baseCenter+pipe.verticalMotion.amplitude-pipe.gap/2-game.ceiling));
      const bottomLength=Math.max(SPRITES.pipeBottom.height,Math.ceil(ground-pipe.baseCenter+pipe.verticalMotion.amplitude-pipe.gap/2));
      drawPipe(ctx,0,-topLength,pipe.width,topLength,true);
      ctx.translate(0,pipe.gap);
      drawPipe(ctx,0,0,pipe.width,bottomLength);
      ctx.restore();continue;
    }
    drawPipe(ctx, pipeX, game.ceiling, pipe.width, center - pipe.gap / 2-game.ceiling, true);
    // Hide the shaft's final pixel beneath the foreground at every scale.
    drawPipe(ctx, pipeX, center + pipe.gap / 2, pipe.width, ground - center - pipe.gap / 2 + 1);
  }
  for(const [pipe,post] of upperOverlays)drawLevel3Post(pipe,post,true);
  ctx.restore();
  if (loaded) {
    // Actual flaps reset flapElapsed, restarting the faster official wing cycle.
    const flying = game.state === 'playing';
    const wing = impact ? impact.wing : wingPose(flying ? flapElapsed : clock, flying, game.bird.vy);
    if (screen === 'home') {
      if(!gameUI.modalActive){
        drawSprite(ctx, 'title', ox + 55, oy + 86);
        drawBird(ctx, ox + 144, oy + 164 + (reducedMotion ? 0 : idleBob(clock)), wing, 0, menuBird);
      }
    } else {
      if (!impact || (!reducedMotion && impact.elapsed < TIMING.headerDelay)) drawNumber(ctx, game.score, width / 2, view.scoreY);
      const readyOpacity = reducedMotion ? readyExitAge === null ? 1 : 0 : readyExitAge === null ? Math.min(1, readyAge / TIMING.readyIn) : Math.max(0, 1 - readyExitAge / TIMING.readyOut);
      if (readyOpacity > 0 && ['ready', 'playing'].includes(screen)) {
        ctx.save(); ctx.globalAlpha = readyOpacity;
        drawSprite(ctx, 'ready', ox + 46, oy + 84);
        // Extra-wide phones reveal scenery behind the bird. Keep at least the
        // original 54px separation from the tutorial bird in that framing.
        drawSprite(ctx, 'tutorial', Math.max(ox + 87,game.bird.x-3), oy + 156); ctx.restore();
      }
      birdTilt = impact ? impactPresentation(impact.elapsed, impact.startingAngle, reducedMotion).angle : game.state === 'ready' ? 0 : flapAngle(flapElapsed, game.bird.vy);
      drawBird(ctx, game.bird.x, cameraOrigin+pose.birdY + (screen === 'ready' && !reducedMotion ? idleBob(clock) : 0), wing, birdTilt, runBird);
      if (impact) renderResults(ox, oy);
    }
    lastWing = wing;
  }
  drawGround(ctx, width, sceneGround, landDistance);
  if (loaded && screen === 'home') drawSprite(ctx,'copyright',ox+81,sceneGround+19);
  if (impact) {
    ctx.save(); ctx.fillStyle = '#fff'; ctx.globalAlpha = impactPresentation(impact.elapsed, impact.startingAngle, reducedMotion).flash;
    ctx.fillRect(0, 0, width, view.sceneHeight); ctx.restore();
  }
  if (sceneBlack > 0) {
    ctx.save(); ctx.fillStyle = '#000'; ctx.globalAlpha = sceneBlack;
    ctx.fillRect(0, 0, width, view.sceneHeight); ctx.restore();
  }
}
requestAnimationFrame(frame);
function initializeAssets() {
  Promise.all([loadAssets(), loadUIAssets(), audio.ready]).then(() => { loaded = true; gameUI.load(); updateControls(); paintControls(); }).catch(error => console.error(error));
}
initializeAssets();
