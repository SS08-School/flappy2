// Native-pixel measurements from the supplied v1.3 gameplay reference.
import { LEVEL2_TEST_SCORE, LEVEL3_TEST_SCORE, LEVEL3_PIPE_SPEED, Level3Director, createLevel3Chunk, pipePose, level3PipeHits, pipeBounds, pipeScoreX, triangle } from './difficulty.mjs';
export const METRICS = { width: 288, height: 384, maxAspectRatio: 16 / 10, groundHeight: 48, birdWidth: 34, birdHeight: 24, pipeWidth: 52 };
const referenceBirdX = width => 90 + (width - METRICS.width) * .3;
const maxWorldWidth = METRICS.height * METRICS.maxAspectRatio;
const firstPipeDistance=maxWorldWidth-referenceBirdX(maxWorldWidth);
// Extra-wide phones reveal more of the world behind the bird. The visible
// approach distance and the first pipe's offscreen arrival stay unchanged.
const birdX=width=>Math.max(referenceBirdX(width),width-firstPipeDistance);
export const PHYSICS = { speed: 120, spacing: 156, gap: 100, gravity: 1100, flap: -330, firstPipeDistance, step: 1 / 60 };
export const LEVEL2_PHYSICS = { gap:108, minCenter:100, maxCenter:236, speed:36 };

export function viewportLayout(width, height, { uncapped=false }={}) {
  const pixelsWide=Math.max(1,uncapped?width:Math.min(width,height*METRICS.maxAspectRatio));
  const pixelsHigh=Math.max(1,height);
  const portraitPhone=uncapped&&pixelsHigh/pixelsWide>=1.6;
  let scale=Math.min(pixelsHigh/METRICS.height,pixelsWide/METRICS.width);
  // The iPhone reference uses the original ~512px-tall scene and 112px ground.
  // Enlarge every sprite together on taller phones, with at least 256px across
  // so the complete 238px scorecard and 248px button row remain visible.
  if(portraitPhone)scale=Math.max(scale,Math.min(pixelsHigh/512,pixelsWide/256));
  const groundHeight=portraitPhone?112:METRICS.groundHeight;
  return {scale,width:pixelsWide/scale,height:METRICS.height,sceneHeight:pixelsHigh/scale,groundHeight,pixelsWide,pixelsHigh};
}

export class Game {
  constructor({ width = METRICS.width, height = METRICS.height, sceneHeight=METRICS.height, groundHeight=METRICS.groundHeight, random = Math.random, onEvent = () => {}, chunkPrefetch = null } = {}) {
    this.width = Math.max(1,width); this.height = METRICS.height;this.groundHeight=groundHeight;
    this.sceneHeight=Math.max(METRICS.height+groundHeight-METRICS.groundHeight,sceneHeight); this.random = random; this.onEvent = onEvent;
    this.chunkPrefetch=chunkPrefetch;this.reset();
  }
  get routeGround(){return this.height-METRICS.groundHeight;}
  get cameraY(){return(this.sceneHeight-this.height-this.groundHeight+METRICS.groundHeight)/2;}
  get ceiling(){return-this.cameraY;}
  get ground() { return this.routeGround+this.cameraY; }
  get pipeStartX() { return this.bird.x + PHYSICS.firstPipeDistance; }
  get speed() { return this.difficulty === 3 ? LEVEL3_PIPE_SPEED : PHYSICS.speed; }
  reset() {
    this.state = 'ready'; this.score = 0; this.distance = 0; this.elapsed = 0; this.accumulator = 0;
    this.bird = { x: birdX(this.width), y: 188, vy: 0, radius: 12 };
    this.pipes = [];
    this.nextPipeAt = 0;
    this.difficulty = 1; this.chunkSerial = 0; this.lastChunkKind = null;
    this.classicSpawned = 0; this.level3Queued = false; this.nextChunkX = null;
    this.classicCenters = [];
    this.lastExitCenter = null; this.lastExitPort = null;
    this.level3Director = null;
    this.pendingChunk=null;this.chunkPrefetch?.reset();
  }
  resize(width, height, sceneHeight=METRICS.height, groundHeight=METRICS.groundHeight) {
    // Camera edges may reveal more sky/ground. Obstacle coordinates, openings,
    // motion rails, velocities and the bird's current position stay unchanged.
    const oldX=this.bird.x;
    this.width=Math.max(1,width);this.groundHeight=groundHeight;
    this.sceneHeight=Math.max(METRICS.height+groundHeight-METRICS.groundHeight,sceneHeight);
    this.bird.x=birdX(this.width);
    const shift=this.bird.x-oldX;
    if(this.nextChunkX!==null)this.nextChunkX+=shift;
    for(const pipe of this.pipes){
      pipe.x+=shift;
      if(pipe.level===3){pipe.referenceBirdX+=shift;Object.assign(pipe,pipePose(pipe));}
    }
  }
  presentation() {
    if (!['playing', 'falling'].includes(this.state)) return { birdY: this.bird.y, pipeOffset: 0 };
    // Preview the unsimulated fraction using the same arc as committed steps.
    const remainder = Math.max(0, Math.min(PHYSICS.step, this.accumulator));
    return {
      birdY: Math.max(this.ceiling+this.bird.radius, Math.min(this.ground - this.bird.radius,
        this.bird.y + this.bird.vy * remainder + PHYSICS.gravity * remainder * (remainder + PHYSICS.step) / 2)),
      pipeOffset: this.state === 'playing' ? -this.speed * remainder : 0,
    };
  }
  pipeCenter(pipe, lookahead = 0) {
    if(pipe.level!==2)return pipe.center;
    const motion=pipe.verticalMotion;
    return pipe.baseCenter+motion.amplitude*triangle(this.elapsed+lookahead,motion.period,motion.phase);
  }
  spawnPipe(x, level = 1) {
    const margin = 50;
    let center=level===2?(LEVEL2_PHYSICS.minCenter+LEVEL2_PHYSICS.maxCenter)/2:undefined;
    for(let attempt=0;level!==2&&attempt<8;attempt++){
      center = margin + PHYSICS.gap / 2 + this.random() * (this.routeGround - margin * 2 - PHYSICS.gap);
      if(this.classicCenters.every(y=>Math.abs(y-center)>=16))break;
    }
    this.classicCenters.push(center);if(this.classicCenters.length>2)this.classicCenters.shift();
    const pipe={ x, center, gap:level===2?LEVEL2_PHYSICS.gap:PHYSICS.gap, width: METRICS.pipeWidth, scored: false, level };
    if(level===2){
      // All pairs traverse the same full rail at the same constant speed.
      // Their independent phase chooses both initial height and direction.
      const amplitude=(LEVEL2_PHYSICS.maxCenter-LEVEL2_PHYSICS.minCenter)/2;
      pipe.baseCenter=center;
      const cohort=this.pipes.filter(p=>p.level===2),previous=cohort.at(-1);
      const phaseGap=(a,b)=>{const d=Math.abs(a-b);return Math.min(d,1-d);};
      const distinct=phase=>{
        if(previous){
          const gap=phaseGap(phase,previous.verticalMotion.phase);
          // Allow shared directions at visibly different heights, without
          // close following or a perfectly alternating, mirrored sequence.
          if(gap<.17||gap>.4)return false;
        }
        // Equal rails imply equal periods, so offset every pair's endpoint
        // times. Neither upper nor lower reversals should happen together.
        return cohort.every(p=>{const gap=phaseGap(phase,p.verticalMotion.phase);return gap>=.055&&Math.abs(gap-.5)>=.055;});
      };
      let phase;
      for(let attempt=0;attempt<24;attempt++){
        phase=this.random()%1;
        if(distinct(phase))break;
      }
      // A bounded fallback also handles constant random test sources; normal
      // runs keep independently sampled phases rather than fixed alternation.
      if(!distinct(phase))for(let i=1;i<=256;i++){
        const candidate=(phase+i/256)%1;
        if(distinct(candidate)){phase=candidate;break;}
      }
      pipe.verticalMotion={amplitude,period:4*amplitude/LEVEL2_PHYSICS.speed,phase,speed:LEVEL2_PHYSICS.speed};
      pipe.center=this.pipeCenter(pipe);
    }
    this.pipes.push(pipe);
    this.classicSpawned++;
  }
  appendLevel3Chunk() {
    if(!this.pendingChunk){
      const last=this.pipes.at(-1),id=this.chunkSerial;
      this.level3Director ||= new Level3Director(this.random);
      let entryCenter=this.lastExitCenter ?? last?.center ?? this.routeGround/2;
      if(id===0&&last&&last.level!==3){
        // Plan the handoff at the last pair's future crossing height, not its
        // offscreen spawn height. Stage 2 keeps moving while stage 3 is queued.
        const crossing=Math.max(0,(last.x+last.width/4-this.bird.x)/PHYSICS.speed);
        const center=this.pipeCenter(last,crossing);
        entryCenter=center+(center<this.routeGround/2?40:-40);
      }
      this.pendingChunk={distance:this.distance,birdX:this.bird.x,options:{
        x: this.nextChunkX ?? Math.max(this.pipeStartX, last ? last.x + PHYSICS.spacing + 16 : this.pipeStartX),
        ground: this.routeGround, entryCenter,
        entryPort: this.lastExitPort,
        previousKind: this.lastChunkKind, id, random: this.random, width: METRICS.pipeWidth,
        kind: this.level3Director.next(id),
        referenceBirdX: this.bird.x,
      }};
    }
    const pending=this.pendingChunk;
    const chunk=this.chunkPrefetch?this.chunkPrefetch.take(pending.options):createLevel3Chunk(pending.options);
    if(!chunk)return false;
    // Worker delivery must not rewind world scrolling or change motion phase.
    // Apply only the travel/camera shift since the immutable request was made.
    if(this.chunkPrefetch){
      const shift=this.bird.x-pending.birdX-(this.distance-pending.distance);
      for(const pipe of chunk.pipes){pipe.x+=shift;pipe.referenceBirdX=this.bird.x;Object.assign(pipe,pipePose(pipe));}
      for(const key of ['startX','coreStartX','endX','nextX','connectionEndX'])if(chunk[key]!==undefined)chunk[key]+=shift;
      chunk.safePath=chunk.safePath.map(([x,y])=>[x+shift,y]);
    }
    this.pendingChunk=null;this.chunkSerial++;
    this.pipes.push(...chunk.pipes); this.lastChunkKind = chunk.kind;
    this.nextChunkX = chunk.nextX;
    this.lastExitCenter = chunk.exitCenter;
    this.lastExitPort = chunk.exitPort;
    return true;
  }
  activateLevel3() {
    if (this.difficulty === 3 || this.score < LEVEL3_TEST_SCORE) return;
    this.difficulty = 3;
    // Level 3 is already queued after five classic and four moving pairs.
    // Switching levels changes no positions and inserts no transition gap.
    if (!this.level3Queued) { this.level3Queued = true; this.appendLevel3Chunk(); }
    this.onEvent('difficulty', { level: 3 });
  }
  activateDifficulty() {
    if(this.score>=LEVEL3_TEST_SCORE){this.activateLevel3();return;}
    if(this.difficulty===1&&this.score>=LEVEL2_TEST_SCORE){
      this.difficulty=2;this.onEvent('difficulty',{level:2});
    }
  }
  start() { this.reset(); this.state = 'playing'; this.spawnPipe(this.pipeStartX); this.flap(); }
  flap() {
    if (this.state !== 'playing') return;
    // Finish time BEFORE the input with the old velocity. The new impulse
    // must never be aged by time that passed before the key/pointer event.
    const pending = Math.max(0, this.accumulator); this.accumulator = 0;
    if (pending > 1e-10) this.step(pending);
    if (this.state !== 'playing') return;
    this.bird.vy = PHYSICS.flap; this.onEvent('flap');
  }
  end() {
    if (this.state === 'over') return;
    this.state = 'over'; this.onEvent('over', { score: this.score });
  }
  hit() {
    if (this.state !== 'playing') return;
    this.state = 'falling'; this.bird.vy = Math.max(0, this.bird.vy);
    this.onEvent('hit');
  }
  update(dt) {
    if (!['playing', 'falling'].includes(this.state)) return;
    this.accumulator += Math.max(0, Math.min(dt, .1));
    while (this.accumulator + 1e-10 >= PHYSICS.step) {
      this.accumulator -= PHYSICS.step;
      this.step(PHYSICS.step);
      if (this.state === 'over') { this.accumulator = 0; break; }
    }
  }
  step(dt) {
    // This composes exactly across fractional input boundaries and equals
    // the original semi-implicit 60 Hz arc for a full fixed step.
    this.bird.y += this.bird.vy * dt + PHYSICS.gravity * dt * (dt + PHYSICS.step) / 2;
    this.bird.vy += PHYSICS.gravity * dt;
    if (this.state === 'playing' && this.bird.y - this.bird.radius <= this.ceiling) {
      this.bird.y = this.ceiling+this.bird.radius; this.hit();
    }
    if (this.state === 'playing') {
      const delta = this.speed * dt;
      this.distance += delta; this.elapsed += dt;
      this.activateDifficulty();
      if (this.nextChunkX !== null) this.nextChunkX -= delta;
      for (const pipe of this.pipes) {
        pipe.x -= delta;
        if (pipe.level === 3) { pipe.referenceBirdX = this.bird.x; Object.assign(pipe, pipePose(pipe)); }
        else if(pipe.level===2)pipe.center=this.pipeCenter(pipe);
      }
      while (!this.level3Queued && this.elapsed + 1e-10 >= this.nextPipeAt) {
        if (this.classicSpawned >= LEVEL3_TEST_SCORE) {
          this.level3Queued = true; this.appendLevel3Chunk(); break;
        }
        // Queue the following pipe a full spacing beyond the shared start
        // edge, before it can enter even the widest supported viewport.
        this.spawnPipe(this.pipeStartX + PHYSICS.spacing - (this.elapsed - this.nextPipeAt) * PHYSICS.speed,this.classicSpawned>=LEVEL2_TEST_SCORE?2:1);
        this.nextPipeAt += PHYSICS.spacing / PHYSICS.speed;
      }
      // Build captured chunks far enough ahead that even the angled banks
      // exist before entering the view. Prefetch never adds physical spacing.
      while (this.level3Queued && (this.nextChunkX===null || this.nextChunkX < this.pipeStartX + 800)) {
        if(!this.appendLevel3Chunk())break;
      }
      for (const pipe of this.pipes) {
        const r = this.bird.radius;
        const collision = pipe.level === 3 ? level3PipeHits(pipe, this.bird, this.ground,this.ceiling)
          : this.bird.x + r > pipe.x && this.bird.x - r < pipe.x + pipe.width && (this.bird.y - r < pipe.center - pipe.gap / 2 || this.bird.y + r > pipe.center + pipe.gap / 2);
        if (collision) {
          this.hit(); break;
        }
        if (!pipe.scored && (pipe.level === 3 ? pipeScoreX(pipe) : pipe.x + pipe.width / 4) < this.bird.x) {
          pipe.scored = true; this.score++; this.activateDifficulty(); this.onEvent('score', { score: this.score });
        }
      }
      this.pipes = this.pipes.filter(pipe => pipe.level === 3
        ? pipeBounds(pipe, this.ground,0,undefined,this.ceiling).maxX > 0 : pipe.x > -METRICS.pipeWidth);
    }
    if (this.bird.y + this.bird.radius >= this.ground) {
      if (this.state === 'playing') this.hit();
      this.bird.y = this.ground - this.bird.radius; this.bird.vy = 0; this.end();
    }
  }
}
