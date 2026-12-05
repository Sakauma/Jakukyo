import * as THREE from 'three';
import { flowerName } from '../game/flowerName';
import { getTheme, themeArtKey } from './themes';
import type { TableTheme } from './themes';
import { drawPixelSymbol, PIXEL_TILE_WIDTH, PIXEL_TILE_HEIGHT, tileSymbol } from './tileArt';
export { tileName } from '../presentation/tileName';

const textures = new Map<string, THREE.CanvasTexture>();
const WIDTH = 256, HEIGHT = 352;

function surface(width = WIDTH, height = HEIGHT) {
  const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height;
  return { canvas, ctx: canvas.getContext('2d')! };
}

function texture(canvas: HTMLCanvasElement, color = true) {
  const result = new THREE.CanvasTexture(canvas);
  if (color) result.colorSpace = THREE.SRGBColorSpace;
  result.anisotropy = 4;
  return result;
}

/** Mature CC0 symbols are shared by the 3D material, river history, and settlement UI. */
export function drawGlyph(ctx: CanvasRenderingContext2D, code: string, theme: TableTheme) {
  const symbol = tileSymbol(code);
  if (symbol) { ctx.drawImage(symbol, 8, 10, 240, 332); return; }
  if (code[0] !== 'f') return;
  const rank = Number(code[1]);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = rank <= 4 ? theme.red : theme.green;
  ctx.font = 'bold 145px "KaiTi", "STKaiti", serif';
  ctx.fillText(flowerName(code), 128, 155);
  ctx.strokeStyle = rank <= 4 ? theme.green : theme.red; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(74, 267); ctx.quadraticCurveTo(122, 245, 180, 269); ctx.stroke();
  ctx.fillStyle = theme.ink; ctx.font = '30px Georgia, serif'; ctx.fillText(String(rank), 128, 299);
}
export function tileSurface(code: string, theme: TableTheme = getTheme(), small = false, turns = 0) {
  const riverInk=small && (code[0]==='m' || code[0]==='s');
  const key = `${themeArtKey(theme)}:${code}${theme.pixel && small ? ':small:' + turns : riverInk ? ':river-ink' : ''}`;
  if (theme.pixel) {
    if (!textures.has(key)) {
      const { canvas, ctx } = surface(PIXEL_TILE_WIDTH, PIXEL_TILE_HEIGHT);
      ctx.fillStyle = theme.tileFace; ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#dbc9a8'; ctx.fillRect(canvas.width - 1, 1, 1, canvas.height - 1); ctx.fillRect(1, canvas.height - 1, canvas.width - 1, 1);
      ctx.imageSmoothingEnabled = false;
      if(riverInk) ctx.filter='brightness(.82)';
      drawPixelSymbol(ctx, code, small, turns);
      const map = new THREE.CanvasTexture(canvas);
      map.colorSpace = THREE.SRGBColorSpace;
      map.magFilter = map.minFilter = THREE.NearestFilter; map.generateMipmaps = false;
      textures.set(key, map);
    }
    return { map: textures.get(key)!, bump: null, roughness: null };
  }
  if (!textures.has(key)) {
    const glyph = surface(); drawGlyph(glyph.ctx, code, theme);
    const face = surface(); face.ctx.fillStyle = theme.tileFace; face.ctx.fillRect(0, 0, WIDTH, HEIGHT);
    // 白玉：自上而下的冷暖渐变；外圈一道金线。亮度都高于墨色阈值，不影响牌面可读性。
    const jade = face.ctx.createLinearGradient(0, 0, 0, HEIGHT);
    jade.addColorStop(0, 'rgba(255,255,255,.5)'); jade.addColorStop(.5, 'rgba(255,255,255,0)'); jade.addColorStop(1, 'rgba(132,150,232,.14)');
    face.ctx.fillStyle = jade; face.ctx.fillRect(0, 0, WIDTH, HEIGHT);
    face.ctx.strokeStyle = 'rgba(206,164,88,.5)'; face.ctx.lineWidth = 3; face.ctx.strokeRect(10, 10, WIDTH - 20, HEIGHT - 20);
    if (riverInk) {
      // Thicken the original transparent strokes before mipmapping. At far
      // seats the gain is a fraction of a screen pixel, not an outline or a blur.
      face.ctx.filter='brightness(.80)';
      for(const [x,y] of [[-2,0],[2,0],[0,-2],[0,2]]) face.ctx.drawImage(glyph.canvas,x,y);
    } else {
      face.ctx.shadowColor = 'rgba(45,35,26,.28)'; face.ctx.shadowBlur = 1.1; face.ctx.shadowOffsetY = .8;
    }
    face.ctx.drawImage(glyph.canvas, 0, 0); textures.set(key, texture(face.canvas));
  }
  const engraving = tileEngraving(code, theme);
  return { map: textures.get(key)!, bump: engraving.bump, roughness: engraving.roughness };
}

/**
 * The glyph's relief, shared by every painted face: a shallow bite for the
 * bump and a duller patch for the roughness. Cached per code so the lit
 * table and the flat portraits never upload it twice.
 */
export function tileEngraving(code: string, theme: TableTheme = getTheme()) {
  if (!textures.has(`engraving:${code}`)) {
    const glyph = surface(); drawGlyph(glyph.ctx, code, theme);
    const image = glyph.ctx.getImageData(0, 0, WIDTH, HEIGHT), bump = surface(128, 176), rough = surface(128, 176);
    const bumpPixels = bump.ctx.createImageData(128, 176), roughPixels = rough.ctx.createImageData(128, 176);
    for (let y = 0; y < 176; y++) for (let x = 0; x < 128; x++) {
      const target = (y * 128 + x) * 4, source = ((y * 2) * WIDTH + x * 2) * 4;
      const luminance = (image.data[source] * .2126 + image.data[source + 1] * .7152 + image.data[source + 2] * .0722) / 255;
      const alpha = (image.data[source + 3] / 255) * (1 - luminance), height = 245 - Math.round(alpha * 155), roughness = 140 + Math.round(alpha * 72);
      for (let channel = 0; channel < 3; channel++) { bumpPixels.data[target + channel] = height; roughPixels.data[target + channel] = roughness; }
      bumpPixels.data[target + 3] = roughPixels.data[target + 3] = 255;
    }
    bump.ctx.putImageData(bumpPixels, 0, 0); rough.ctx.putImageData(roughPixels, 0, 0);
    textures.set(`engraving:${code}`, texture(bump.canvas, false)); textures.set(`rough:${code}`, texture(rough.canvas, false));
  }
  return { bump: textures.get(`engraving:${code}`)!, roughness: textures.get(`rough:${code}`)! };
}

export function tileTexture(code: string, theme: TableTheme = getTheme()) { return tileSurface(code, theme).map; }

/** A two-ink woven knot, painted on the reverse only (not stretched over the sides). */
export function pixelBackTexture(theme: TableTheme) {
  const key = `pixel-back:${theme.id}`;
  if (!textures.has(key)) {
    const { canvas, ctx } = surface(32, 44);
    // A stamped split feather, with a single light cut and two clipped corners.
    // All closed backs share the die, regardless of the concealed tile code.
    ctx.fillStyle = theme.background; ctx.fillRect(0,0,32,44);
    ctx.fillStyle = theme.tileBack; ctx.fillRect(2,2,28,40);
    ctx.fillStyle = theme.ui.line;
    for(const [x,y,w,h] of [[3,3,16,1],[3,4,1,11],[12,40,17,1],[28,29,1,11]]) ctx.fillRect(x,y,w,h);
    const feather=['........##','......####','.....###.#','...####.#.','..####.##.','.###..##..','###.###...','##.###....','..###.....','.##.......'];
    if(theme.motif!=='plain') feather.forEach((line,y)=>[...line].forEach((p,x)=>{
      if(p==='#')ctx.fillRect(6+x*2,11+y*2,2,2);
    }));
    else ctx.fillRect(10,20,12,3);
    const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace;
    map.magFilter = THREE.NearestFilter; textures.set(key, map);
  }
  return textures.get(key)!;
}

function noise(seed: number) {
  let value = seed;
  return () => { value = (Math.imul(value, 1664525) + 1013904223) >>> 0; return value / 4294967296; };
}

export function feltSurface(theme: TableTheme) {
  const key = `felt:${theme.id}`;
  if (!textures.has(key)) {
    const size = 512;
    const cloth = surface(size, size), relief = surface(size, size), random = noise(173), broad = noise(431);
    const base = new THREE.Color(theme.felt); base.convertLinearToSRGB();
    // Two value-noise lattices tile across the cloth: brushed patches and the nap
    // itself. Per-pixel fibre alone averages out at table distance.
    const lattice = (cells: number) => {
      const values = Array.from({ length: cells * cells }, () => broad());
      return (x: number, y: number) => {
        const fx = x / size * cells, fy = y / size * cells;
        const x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0;
        const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
        const at = (i: number, j: number) => values[((j % cells) + cells) % cells * cells + ((i % cells) + cells) % cells];
        const top = at(x0, y0) + (at(x0 + 1, y0) - at(x0, y0)) * sx;
        const bottom = at(x0, y0 + 1) + (at(x0 + 1, y0 + 1) - at(x0, y0 + 1)) * sx;
        return top + (bottom - top) * sy;
      };
    };
    const patch = lattice(5), nap = lattice(36);
    const pixels = cloth.ctx.createImageData(size, size), heights = relief.ctx.createImageData(size, size);
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const at = (y * size + x) * 4, fiber = random(), weave = ((x + Math.floor(y / 2)) % 4 < 2 ? 1 : -1);
      const shade = .93 + (patch(x, y) - .5) * .09 + (nap(x, y) - .5) * .16 + fiber * .06 + weave * .014;
      pixels.data[at] = Math.min(255, base.r * 255 * shade); pixels.data[at + 1] = Math.min(255, base.g * 255 * shade); pixels.data[at + 2] = Math.min(255, base.b * 255 * shade); pixels.data[at + 3] = 255;
      heights.data[at] = heights.data[at + 1] = heights.data[at + 2] = 110 + (patch(x, y) - .5) * 30 + (nap(x, y) - .5) * 90 + fiber * 40 + weave * 13; heights.data[at + 3] = 255;
    }
    cloth.ctx.putImageData(pixels, 0, 0); relief.ctx.putImageData(heights, 0, 0);
    if (theme.motif === 'petal') {
      cloth.ctx.fillStyle = 'rgba(255,224,235,.035)';
      for (let i = 0; i < 5; i++) { cloth.ctx.save(); cloth.ctx.translate(256, 256); cloth.ctx.rotate(i * Math.PI * 2 / 5); cloth.ctx.beginPath(); cloth.ctx.ellipse(0, -40, 18, 36, 0, 0, Math.PI * 2); cloth.ctx.fill(); cloth.ctx.restore(); }
    } else if (theme.motif === 'stars') {
      cloth.ctx.strokeStyle = 'rgba(216,232,255,.045)'; cloth.ctx.lineWidth = 2;
      cloth.ctx.beginPath(); cloth.ctx.moveTo(256, 220); cloth.ctx.lineTo(256, 292); cloth.ctx.moveTo(220, 256); cloth.ctx.lineTo(292, 256); cloth.ctx.stroke();
    }
    const map = texture(cloth.canvas), bump = texture(relief.canvas, false);
    for (const tex of [map, bump]) { tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(11, 11); }
    textures.set(key, map); textures.set(`${key}:bump`, bump);
  }
  return { map: textures.get(key)!, bump: textures.get(`${key}:bump`)! };
}


export function woodSurface(theme: TableTheme) {
  const key = `wood:${theme.id}`;
  if (!textures.has(key)) {
    const W = 1024, H = 256;
    const wood = surface(W, H), relief = surface(W, H), random = noise(917);
    const base = new THREE.Color(theme.rail); base.convertLinearToSRGB();
    const pixels = wood.ctx.createImageData(W, H), heights = relief.ctx.createImageData(W, H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const at = (y * W + x) * 4, u = x / W * Math.PI * 2;
      // Cathedral figure: slow arches that wander along the board and tile across it.
      const warp = Math.sin(u) * 9 + Math.sin(u * 2 + y * .035) * 11;
      const ring = Math.sin((y + warp) * .19) * .5 + .5;
      // Latewood lines are darker and stand a little proud of the earlywood.
      const grain = -Math.pow(ring, 2.4) * .2 + Math.sin((y + warp) * 1.9) * .035 + (random() - .5) * .05;
      // Pores: short dark flecks that follow the grain.
      const pore = random() < .016 ? -.18 : 0;
      const shade = 1.04 + grain + pore;
      pixels.data[at] = Math.min(255, base.r * 255 * shade); pixels.data[at + 1] = Math.min(255, base.g * 255 * shade); pixels.data[at + 2] = Math.min(255, base.b * 255 * shade); pixels.data[at + 3] = 255;
      heights.data[at] = heights.data[at + 1] = heights.data[at + 2] = 128 + (grain + pore) * 300; heights.data[at + 3] = 255;
    }
    wood.ctx.putImageData(pixels, 0, 0); relief.ctx.putImageData(heights, 0, 0);
    const map = texture(wood.canvas), bump = texture(relief.canvas, false);
    for (const tex of [map, bump]) { tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(5, 1); }
    textures.set(key, map); textures.set(`${key}:bump`, bump);
  }
  return { map: textures.get(key)!, bump: textures.get(`${key}:bump`)! };
}

/** The lamp over the cloth: a warm pool a little towards the player, soft occlusion along the four edges. */
export function feltShadeTexture() {
  const existing = textures.get('felt-shade'); if (existing) return existing;
  const { canvas, ctx } = surface(512, 512), depth = 84;
  for (const [x0, y0, x1, y1] of [[0, 0, 0, depth], [0, 512, 0, 512 - depth], [0, 0, depth, 0], [512, 0, 512 - depth, 0]]) {
    const gradient = ctx.createLinearGradient(x0, y0, x1, y1);
    gradient.addColorStop(0, 'rgba(0,0,0,.5)'); gradient.addColorStop(.3, 'rgba(0,0,0,.2)'); gradient.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gradient; ctx.fillRect(0, 0, 512, 512);
  }
  const pool = ctx.createRadialGradient(256, 300, 30, 256, 300, 330);
  pool.addColorStop(0, 'rgba(255,246,226,.12)'); pool.addColorStop(.55, 'rgba(255,246,226,.05)'); pool.addColorStop(1, 'rgba(255,246,226,0)');
  ctx.fillStyle = pool; ctx.fillRect(0, 0, 512, 512);
  const result = texture(canvas); textures.set('felt-shade', result); return result;
}

export function contactTexture() {
  const existing = textures.get('contact'); if (existing) return existing;
  const shadow = surface(64, 64);
  const gradient = shadow.ctx.createRadialGradient(32, 32, 6, 32, 32, 31);
  gradient.addColorStop(0, 'rgba(0,0,0,.42)'); gradient.addColorStop(.5, 'rgba(0,0,0,.2)'); gradient.addColorStop(1, 'rgba(0,0,0,0)');
  shadow.ctx.fillStyle = gradient; shadow.ctx.fillRect(0, 0, 64, 64);
  const result = texture(shadow.canvas); textures.set('contact', result); return result;
}
