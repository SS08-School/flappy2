// All coordinates are true 1x1 pixels in the user's modified sheet.
// UI canvases display these at 2 world pixels per source pixel, uniformly.
export const UI_SPRITES = {
  panel: [663, 11, 136, 127], back: [762, 215, 34, 14],
  account: [756, 247, 47, 14], login: [762, 263, 35, 14],
  register: [755, 279, 49, 14], logout: [343, 398, 43, 14],
  platinum: [801, 68, 11, 11], gold: [801, 80, 11, 11],
  silver: [801, 92, 11, 11], bronze: [801, 104, 11, 11],
  scroll: [802, 24, 4, 39], field: [662, 356, 57, 8],
  // Use the version inside the leaderboard mockup, not the loose variation.
  fullscreen: [565, 260, 13, 14],
};
const LETTERS = [[439,4],[444,4],[449,3],[453,4],[458,3],[462,3],[466,4],[471,4],[476,1],[478,4],[483,4],[488,3],[492,5],[498,4],[503,4],[508,4],[513,4],[518,4],[523,4],[528,3],[532,4],[537,5],[543,5],[549,4],[554,3],[558,4]];
const NUMBERS = [[481,4],[440,2],[443,4],[448,4],[453,3],[457,3],[461,4],[466,4],[471,4],[476,4]];
export const GLYPHS = Object.fromEntries([
  ...LETTERS.map(([x,w],i) => [String.fromCharCode(65+i), [x,1,w,6]]),
  ...NUMBERS.map(([x,w],i) => [String(i), [x,17,w,6]]),
  ['?', [439,9,4,6]], ['!', [445,9,1,6]], ['_', [447,9,4,6]],
  ['*', [452,9,4,6]], ['.', [457,9,1,6]], [':', [459,9,1,6]],
]);
const RANKS = [[15,342,6,7],[456,328,3,7],[453,342,6,7],[453,356,6,7],[453,370,6,7],[453,384,6,7],[453,398,6,7],[453,412,6,7],[161,342,6,7],[161,356,6,7]];
let sheet, font, yellowFont, pending;
export function loadUIAssets() {
  return pending ||= new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => {
      sheet = image;
      const makeFont = yellow => {
        const canvas = document.createElement('canvas'); canvas.width = 126; canvas.height = 25;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        ctx.drawImage(sheet, 438, 0, 126, 25, 0, 0, 126, 25);
        const pixels = ctx.getImageData(0, 0, 126, 25);
        for (let i = 0; i < pixels.data.length; i += 4) {
          const white = pixels.data[i] === 255 && pixels.data[i+1] === 255 && pixels.data[i+2] === 255;
          const shadow = pixels.data[i] === 191 && pixels.data[i+1] === 78 && pixels.data[i+2] === 0;
          if (!white && !shadow) pixels.data[i+3] = 0;
          // Exact yellow sampled from the highlighted username in the mockup.
          else if (yellow && white) { pixels.data[i] = 255; pixels.data[i+1] = 228; pixels.data[i+2] = 0; }
        }
        ctx.putImageData(pixels, 0, 0); return canvas;
      };
      font = makeFont(false); yellowFont = makeFont(true); resolve();
    };
    image.onerror = () => { pending = null; reject(new Error('Supplied UI sprite sheet failed to load.')); };
    image.src = '/assets/ui/custom-sprites.png';
  });
}
export function textWidth(text) {
  return Math.max(0, [...String(text).toUpperCase()].reduce((width, char) => width + (char === ' ' ? 3 : (GLYPHS[char]?.[2] ?? 4) + 1), 0) - 1);
}
export function fitText(text, width) {
  const value = String(text).toUpperCase();
  if (textWidth(value) <= width) return value;
  let part = value;
  while (part && textWidth(part + '...') > width) part = part.slice(0, -1);
  return part ? part + '...' : '';
}
export function drawText(ctx, text, x, y, { align = 'left', yellow = false } = {}) {
  if (!font) return;
  let left = Math.round(x - (align === 'center' ? textWidth(text)/2 : align === 'right' ? textWidth(text) : 0));
  ctx.imageSmoothingEnabled = false;
  for (const char of String(text).toUpperCase()) {
    if (char === ' ') { left += 3; continue; }
    const [sx,sy,w,h] = GLYPHS[char] || GLYPHS['?'];
    ctx.drawImage(yellow ? yellowFont : font, sx-438, sy, w+1, h, left, Math.round(y), w+1, h); left += w+1;
  }
}
export function drawUI(ctx, name, x, y, width, height) {
  if (!sheet) return;
  const [sx,sy,w,h] = UI_SPRITES[name]; ctx.imageSmoothingEnabled = false;
  if(name==='field'){
    // The mockup field includes example text. Repeat its blank brown end pixel.
    ctx.drawImage(sheet,sx+w-1,sy,1,1,Math.round(x),Math.round(y),width??w,height??h);return;
  }
  if(name==='scroll'){
    // Shorten only the body. Resampling all 39 rows drops the single-row tips.
    const dx=Math.round(x),dy=Math.round(y),dw=width??w,dh=Math.max(3,Math.round(height??h));
    ctx.drawImage(sheet,sx,sy,w,1,dx,dy,dw,1);
    ctx.drawImage(sheet,sx,sy+1,w,h-2,dx,dy+1,dw,dh-2);
    ctx.drawImage(sheet,sx,sy+h-1,w,1,dx,dy+dh-1,dw,1);
    return;
  }
  ctx.drawImage(sheet,sx,sy,w,h,Math.round(x),Math.round(y),width ?? w,height ?? h);
}
// Extend only the flat fill and borders; pixel corners remain their native size.
export function drawPanel(ctx, width, height, title) {
  if (!sheet) return;
  const [sx,sy,w,h] = UI_SPRITES.panel, edge=3;
  ctx.drawImage(sheet,sx+4,sy+20,1,1,edge,edge,width-edge*2,height-edge*2);
  for (const [ax,aw,dx,dw] of [[0,edge,0,edge],[edge,w-edge*2,edge,width-edge*2],[w-edge,edge,width-edge,edge]]) {
    for (const [ay,ah,dy,dh] of [[0,edge,0,edge],[edge,h-edge*2,edge,height-edge*2],[h-edge,edge,height-edge,edge]]) {
      if (ax===edge && ay===edge) continue;
      ctx.drawImage(sheet,sx+ax,sy+ay,aw,ah,dx,dy,dw,dh);
    }
  }
  drawText(ctx,title,width/2,7,{align:'center'});
}
export function paintButton(canvas, name, label, maxWidth=Infinity) {
  if(!sheet)return;
  const s = UI_SPRITES[name], width = label ? Math.min(maxWidth,Math.max(s[2],textWidth(label)+12)) : s[2];
  const lines=[String(label??'').toUpperCase()];
  if(label&&textWidth(label)>width-12){
    let cut=lines[0].length;
    while(cut>1&&textWidth(lines[0].slice(0,cut))>width-12)cut--;
    lines.push(lines[0].slice(cut));lines[0]=lines[0].slice(0,cut);
  }
  const height=s[3]+(lines.length-1)*7;
  canvas.width=width; canvas.height=height; canvas.style.width=`${width*2}px`;canvas.style.height=`${height*2}px`;
  const ctx=canvas.getContext('2d');ctx.imageSmoothingEnabled=false;
  if (!label) { drawUI(ctx,name,0,0); return; }
  const [sx,sy,sw,sh]=s;
  // A one-pixel orange sample clears the baked ACCOUNT text without new art.
  ctx.drawImage(sheet,sx+2,sy+2,1,1,0,0,width,height);
  for(const [ox,ow,dx,dw] of [[0,2,0,2],[2,sw-4,2,width-4],[sw-2,2,width-2,2]]) {
    ctx.drawImage(sheet,sx+ox,sy,ow,2,dx,0,dw,2);
    // Keep the white bottom border and both distinct dark rows intact.
    ctx.drawImage(sheet,sx+ox,sy+sh-3,ow,3,dx,height-3,dw,3);
  }
  ctx.drawImage(sheet,sx,sy+2,2,1,0,2,2,height-5);ctx.drawImage(sheet,sx+sw-2,sy+2,2,1,width-2,2,2,height-5);
  lines.forEach((line,i)=>drawText(ctx,line,width/2,4+i*7,{align:'center'}));
}
export function drawRank(ctx, rank, right, y) {
  const digits=String(rank).split('').map(n=>RANKS[Number(n)]);
  let x=right-digits.reduce((sum,d)=>sum+d[2]+1,0)+1;
  for(const [sx,sy,w,h] of digits){ctx.drawImage(sheet,sx,sy,w,h,x,y,w,h);x+=w+1;}
}
