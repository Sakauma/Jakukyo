import * as THREE from 'three';
import type { TableTheme } from './themes';
import { themeArtKey } from './themes';
import { drawGlyph, tileEngraving } from './tileTextures';

/**
 * The lit table paints its own tiles: bone china on the face, a fired colour
 * layer on the reverse. The flat 2D portraits keep the older painting in
 * tileTextures, so nothing here may change what the UI prints.
 */
const FACE_W = 256, FACE_H = 352;
const BACK_W = 512, BACK_H = 704;

/**
 * The back layer is one canvas with two zones: the motif panel that lands on
 * the rear cap, and the plain band that wraps the four sides. The band keeps
 * a hairline seam near its front edge, where the ivory layer ends.
 */
export const BACK_CAP_U = .70;
export const BACK_CAP_V0 = .25;
export const BACK_SEAM_V = .22;

const textures = new Map<string, THREE.CanvasTexture>();
const backs = new Map<string, { map: THREE.CanvasTexture; bump: THREE.CanvasTexture }>();

function canvas(width: number, height: number) {
  const element = document.createElement('canvas');
  element.width = width; element.height = height;
  return { element, ctx: element.getContext('2d')! };
}

function toTexture(element: HTMLCanvasElement, color = true) {
  const result = new THREE.CanvasTexture(element);
  if (color) result.colorSpace = THREE.SRGBColorSpace;
  result.anisotropy = 4;
  return result;
}

function clamp(value: number, low = 0, high = 1) { return value < low ? low : value > high ? high : value; }

/** Mixes a colour toward white (amount > 0) or black (amount < 0). */
function shade(hex: string, amount: number) {
  const value = parseInt(hex.slice(1), 16);
  const channels = [(value >> 16) & 255, (value >> 8) & 255, value & 255];
  const mixed = channels.map(channel => {
    const target = amount >= 0 ? 255 : 0;
    return Math.round(clamp(channel + (target - channel) * Math.abs(amount), 0, 255));
  });
  return `rgb(${mixed.join(',')})`;
}

/** Pulls a colour towards its own luminance: the back layer stays a colour, not a poster. */
function desaturate(hex: string, amount: number) {
  const value = parseInt(hex.slice(1), 16);
  const channels = [(value >> 16) & 255, (value >> 8) & 255, value & 255];
  const luminance = channels[0] * .2126 + channels[1] * .7152 + channels[2] * .0722;
  const mixed = channels.map(channel => Math.round(channel + (luminance - channel) * amount));
  return `rgb(${mixed.join(',')})`;
}

function roundedRect(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, radius: number) {
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') ctx.roundRect(x, y, width, height, radius);
  else ctx.rect(x, y, width, height);
}

/** A small deterministic generator, so every reload fires the same glaze. */
function seeded(seed: number) {
  let value = seed;
  return () => { value = (Math.imul(value, 1664525) + 1013904223) >>> 0; return value / 4294967296; };
}

/** 骨瓷：釉面中心薄、边缘积厚；左上受光的棱，右下背光的滚边；面板内凹一道浅槽，不与字争。 */
function paintBoneFace(ctx: CanvasRenderingContext2D, theme: TableTheme) {
  // The contrast room stays a plain white card; the others get fired bone.
  const wash = theme.boneFace ? 1 : .42;
  ctx.fillStyle = theme.boneFace ?? theme.tileFace;
  ctx.fillRect(0, 0, FACE_W, FACE_H);
  // Glaze runs thin on the crown and pools towards the foot of the panel.
  const tone = ctx.createLinearGradient(0, 0, 0, FACE_H);
  tone.addColorStop(0, `rgba(255,254,249,${.8 * wash})`);
  tone.addColorStop(.3, `rgba(255,251,240,${.34 * wash})`);
  tone.addColorStop(.7, `rgba(204,180,140,${.14 * wash})`);
  tone.addColorStop(1, `rgba(98,74,42,${.3 * wash})`);
  ctx.fillStyle = tone; ctx.fillRect(0, 0, FACE_W, FACE_H);
  // The rim of a fired panel sits a shade deeper than its middle.
  const rim = ctx.createRadialGradient(FACE_W * .47, FACE_H * .45, FACE_H * .14, FACE_W / 2, FACE_H / 2, FACE_H * .66);
  rim.addColorStop(0, 'rgba(0,0,0,0)'); rim.addColorStop(.62, `rgba(120,96,60,${.06 * wash})`); rim.addColorStop(1, `rgba(78,58,32,${.26 * wash})`);
  ctx.fillStyle = rim; ctx.fillRect(0, 0, FACE_W, FACE_H);
  // The face is dished a hair: its upper left turns away from the lamp, its lower right turns to it.
  const dish = ctx.createLinearGradient(0, 0, FACE_W, FACE_H);
  dish.addColorStop(0, `rgba(70,52,30,${.1 * wash})`); dish.addColorStop(.5, 'rgba(0,0,0,0)'); dish.addColorStop(1, `rgba(255,255,255,${.16 * wash})`);
  ctx.fillStyle = dish; ctx.fillRect(0, 0, FACE_W, FACE_H);
  // Kiln bloom: a few faint clouds, so the glaze never reads as a flat fill.
  const random = seeded(theme.boneFace ? 733 : 411);
  for (let i = 0; i < 16; i++) {
    const x = random() * FACE_W, y = random() * FACE_H, radius = 26 + random() * 46, warm = random() < .55;
    const cloud = ctx.createRadialGradient(x, y, 0, x, y, radius);
    cloud.addColorStop(0, warm ? `rgba(196,160,104,${.075 * wash})` : `rgba(255,255,255,${.11 * wash})`);
    cloud.addColorStop(1, warm ? 'rgba(196,160,104,0)' : 'rgba(255,255,255,0)');
    ctx.fillStyle = cloud; ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }
  // The arris: a lit roll on the upper left, a shaded one on the lower right.
  const arris = ctx.createLinearGradient(0, 0, FACE_W, FACE_H);
  arris.addColorStop(0, `rgba(255,255,255,${.95 * wash})`); arris.addColorStop(.42, `rgba(255,255,255,${.2 * wash})`);
  arris.addColorStop(.58, `rgba(84,62,36,${.06 * wash})`); arris.addColorStop(1, `rgba(84,62,36,${.36 * wash})`);
  roundedRect(ctx, 4.5, 4.5, FACE_W - 9, FACE_H - 9, 15);
  ctx.strokeStyle = arris; ctx.lineWidth = 7; ctx.stroke();
  // A lit lower lip under a shaded upper edge reads as a pressed groove.
  roundedRect(ctx, 17.6, 17.6, FACE_W - 35.2, FACE_H - 35.2, 10);
  ctx.strokeStyle = `rgba(255,255,255,${.78 * wash})`; ctx.lineWidth = 2.6; ctx.stroke();
  roundedRect(ctx, 16.4, 16.4, FACE_W - 32.8, FACE_H - 32.8, 10);
  ctx.strokeStyle = `rgba(86,66,40,${.42 * wash})`; ctx.lineWidth = 2.2; ctx.stroke();
}

/** A glyph silhouette in one flat colour, for the walls of its cut. */
function silhouette(glyph: HTMLCanvasElement, fill: string) {
  const { element, ctx } = canvas(FACE_W, FACE_H);
  ctx.drawImage(glyph, 0, 0);
  ctx.globalCompositeOperation = 'source-in';
  ctx.fillStyle = fill; ctx.fillRect(0, 0, FACE_W, FACE_H);
  return element;
}

export function tileFaceSurface(code: string, theme: TableTheme, small = false, turns = 0) {
  const riverInk = small && (code[0] === 'm' || code[0] === 's');
  const key = `${themeArtKey(theme)}:face:${code}${riverInk ? ':river-ink' : ''}`;
  if (!textures.has(key)) {
    const glyph = canvas(FACE_W, FACE_H); drawGlyph(glyph.ctx, code, theme);
    const face = canvas(FACE_W, FACE_H);
    paintBoneFace(face.ctx, theme);
    if (riverInk) {
      // Same ink the flat river prints: the stroke keeps its weight when the
      // table shrinks it to a few pixels.
      face.ctx.filter = 'brightness(.80)';
      for (const [x, y] of [[-2, 0], [2, 0], [0, -2], [0, 2]]) face.ctx.drawImage(glyph.element, x, y);
    } else {
      // The cut: a lit wall on the lower right, a shaded one on the upper left,
      // and the ink sitting in the bottom of the groove.
      face.ctx.drawImage(silhouette(glyph.element, 'rgba(255,255,255,.72)'), 3, 3.2);
      face.ctx.drawImage(silhouette(glyph.element, 'rgba(40,28,16,.52)'), -2.2, -2.6);
      face.ctx.shadowColor = 'rgba(45,35,26,.3)'; face.ctx.shadowBlur = 1.4; face.ctx.shadowOffsetY = .9;
      face.ctx.drawImage(glyph.element, 0, 0);
    }
    textures.set(key, toTexture(face.element));
  }
  const engraving = tileEngraving(code, theme);
  return { map: textures.get(key)!, bump: engraving.bump, roughness: engraving.roughness };
}

/**
 * The theme motif, engraved into the colour layer: a woven mat, a blossom
 * lattice, stars or a hatch. Cuts sink into the relief canvas and lips stand
 * proud of it, so the lamp reads the pattern as depth rather than print.
 */
function paintMotif(color: CanvasRenderingContext2D, relief: CanvasRenderingContext2D, theme: TableTheme, x: number, y: number, width: number, height: number) {
  const light = shade(theme.tileBack, .24), dark = shade(theme.tileBack, -.14), deep = shade(theme.tileBack, -.4);
  const pen = (ctx: CanvasRenderingContext2D, level: string, draw: (ctx: CanvasRenderingContext2D) => void) => { ctx.strokeStyle = level; ctx.fillStyle = level; draw(ctx); };
  const cut = (level: string, draw: (ctx: CanvasRenderingContext2D) => void) => { pen(color, level, draw); pen(relief, '#474747', draw); };
  const lip = (level: string, draw: (ctx: CanvasRenderingContext2D) => void) => { pen(color, level, draw); pen(relief, '#cdcdcd', draw); };
  // An engraved frame: a dark cut with a lit lower lip.
  cut(dark, ctx => { ctx.lineWidth = 3; ctx.strokeRect(x + 5, y + 5, width - 10, height - 10); });
  lip(light, ctx => { ctx.lineWidth = 1.6; ctx.strokeRect(x + 7.5, y + 7.5, width - 15, height - 15); });
  const cx = x + width / 2, cy = y + height / 2;
  const ring = (ctx: CanvasRenderingContext2D, radius: number, line: number) => { ctx.lineWidth = line; ctx.beginPath(); ctx.arc(cx, cy, radius, 0, Math.PI * 2); ctx.stroke(); };
  const dot = (ctx: CanvasRenderingContext2D, radius: number) => { ctx.beginPath(); ctx.arc(cx, cy, radius, 0, Math.PI * 2); ctx.fill(); };
  const blossom = (size: number) => {
    const petals = (ctx: CanvasRenderingContext2D) => {
      for (let petal = 0; petal < 5; petal++) {
        ctx.save(); ctx.translate(cx, cy); ctx.rotate(petal * Math.PI * 2 / 5);
        ctx.beginPath(); ctx.ellipse(0, -size, size * .48, size, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      }
    };
    pen(color, light, petals); pen(relief, '#b0b0b0', petals);
  };
  // One emblem, cut deep enough to read from across the table. Fine lattices
  // only turn to noise at this distance.
  if (theme.motif === 'weave') {
    cut(deep, ctx => ring(ctx, 62, 3));
    lip(light, ctx => ring(ctx, 55, 2));
    cut(dark, ctx => ring(ctx, 33, 2.4));
    lip(light, ctx => dot(ctx, 12));
  } else if (theme.motif === 'petal') {
    blossom(46);
    cut(deep, ctx => dot(ctx, 8));
  } else if (theme.motif === 'stars') {
    lip(light, ctx => {
      ctx.beginPath();
      for (let point = 0; point < 4; point++) {
        const angle = point * Math.PI / 2 - Math.PI / 2;
        ctx.lineTo(cx + Math.cos(angle) * 50, cy + Math.sin(angle) * 50);
        ctx.lineTo(cx + Math.cos(angle + Math.PI / 4) * 14, cy + Math.sin(angle + Math.PI / 4) * 14);
      }
      ctx.closePath(); ctx.fill();
    });
    cut(deep, ctx => dot(ctx, 6));
  } else {
    cut(deep, ctx => { ctx.lineWidth = 2.6; ctx.strokeRect(cx - 27, cy - 27, 54, 54); });
    lip(light, ctx => { ctx.fillRect(cx - 10, cy - 10, 20, 20); });
  }
}

/** The whole back layer: the motif panel plus the side band, with its own relief. */
export function tileBackSurface(theme: TableTheme) {
  const key = `back:${themeArtKey(theme)}`;
  if (!backs.has(key)) {
    const { element, ctx } = canvas(BACK_W, BACK_H);
    const relief = canvas(BACK_W, BACK_H);
    // A fired colour layer: cleaner and a little lighter than the old flat fill,
    // so the tile carries colour instead of reading as a dark block.
    ctx.fillStyle = desaturate(theme.tileBack, .1); ctx.fillRect(0, 0, BACK_W, BACK_H);
    ctx.fillStyle = 'rgba(255,255,255,.04)'; ctx.fillRect(0, 0, BACK_W, BACK_H);
    // A slow sheen across the cap: fired glaze is never one flat tone.
    const sheen = ctx.createLinearGradient(0, 0, BACK_W * BACK_CAP_U, BACK_H * (1 - BACK_CAP_V0));
    sheen.addColorStop(0, 'rgba(255,255,255,.1)'); sheen.addColorStop(.5, 'rgba(255,255,255,0)'); sheen.addColorStop(1, 'rgba(0,0,0,.1)');
    ctx.fillStyle = sheen; ctx.fillRect(0, 0, BACK_W * BACK_CAP_U, BACK_H * (1 - BACK_CAP_V0));
    // The side band: a slow roll-off and the seam hairline.
    const band = ctx.createLinearGradient(0, BACK_H, 0, BACK_H * BACK_CAP_V0);
    band.addColorStop(0, 'rgba(0,0,0,.2)'); band.addColorStop(.5, 'rgba(0,0,0,.04)'); band.addColorStop(1, 'rgba(255,255,255,.08)');
    ctx.fillStyle = band; ctx.fillRect(0, BACK_H * BACK_CAP_V0, BACK_W, BACK_H * (1 - BACK_CAP_V0));
    const seamY = BACK_H - BACK_SEAM_V * BACK_H;
    // The hairline where the ivory plate meets the coloured layer.
    ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(0, seamY - 1, BACK_W, 8);
    ctx.fillStyle = 'rgba(255,255,255,.16)'; ctx.fillRect(0, seamY + 7, BACK_W, 2);
    relief.ctx.fillStyle = '#808080'; relief.ctx.fillRect(0, 0, BACK_W, BACK_H);
    // The motif panel: the rear cap.
    paintMotif(ctx, relief.ctx, theme, 0, 0, BACK_W * BACK_CAP_U, BACK_H * (1 - BACK_CAP_V0));
    backs.set(key, { map: toTexture(element), bump: toTexture(relief.element, false) });
  }
  return backs.get(key)!;
}