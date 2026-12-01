// Glimmergrove — procedural Canvas 2D art. No images, no fonts beyond system
// stacks. Decorative variation comes from stable cell hashes, never Math.random().

import { CROPS, PALETTE, RULES } from './defs.js';
import { stageOf } from './state.js';

/** Small deterministic hash for per-cell decoration. */
export function cellHash(x, y) {
  let h = (x * 73856093) ^ (y * 19349663);
  h = (h ^ (h >> 13)) * 1274126177;
  return ((h ^ (h >> 16)) >>> 0) / 4294967295;
}

export function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function leaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(len / 2, 0, len / 2, len / 4.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawBackdrop(ctx, w, h, time) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, PALETTE.grove);
  g.addColorStop(1, PALETTE.groveDeep);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // Grass tufts and pale blue flowers around the edges (stable hashes).
  for (let i = 0; i < 90; i += 1) {
    const hx = cellHash(i, 7);
    const hy = cellHash(i, 13);
    const x = hx * w;
    const y = hy * h;
    const edge = y < 26 || y > h - 26 || x < 26 || x > w - 26;
    if (!edge) continue;
    ctx.strokeStyle = i % 5 === 0 ? '#7FA88B' : PALETTE.grass;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 3, y - 7 - (i % 3) * 2);
    ctx.moveTo(x + 2, y);
    ctx.lineTo(x + 4, y - 8 - (i % 2) * 2);
    ctx.stroke();
    if (i % 9 === 0) {
      ctx.fillStyle = '#BFD9E8';
      ctx.beginPath();
      ctx.arc(x + 1, y - 9, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Fireflies drifting slowly (frozen when time is frozen).
  for (let i = 0; i < 14; i += 1) {
    const hx = cellHash(i, 31);
    const hy = cellHash(i, 47);
    const x = hx * w + Math.sin(time / 1400 + i * 1.7) * 14;
    const y = hy * h + Math.cos(time / 1700 + i * 2.3) * 10;
    const glow = 0.35 + 0.3 * Math.sin(time / 500 + i * 2.1);
    ctx.fillStyle = `rgba(241, 207, 105, ${Math.max(0.08, glow)})`;
    ctx.beginPath();
    ctx.arc(x, y, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawLantern(ctx, x, y, time, lit = true) {
  ctx.strokeStyle = '#3A2E22';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, y - 34);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x, y - 34);
  ctx.lineTo(x + 12, y - 34);
  ctx.stroke();
  const flicker = lit ? 0.75 + 0.15 * Math.sin(time / 320 + x) : 0.25;
  ctx.fillStyle = `rgba(232, 184, 75, ${0.18 * flicker})`;
  ctx.beginPath();
  ctx.arc(x + 12, y - 26, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#E8B84B';
  roundRect(ctx, x + 6, y - 33, 12, 15, 4);
  ctx.fill();
  ctx.fillStyle = '#3A2E22';
  ctx.fillRect(x + 4, y - 35, 16, 3);
  ctx.fillRect(x + 4, y - 18, 16, 3);
}

export function drawBed(ctx, cell, rect, time) {
  const { x, y, w, h } = rect;
  if (!cell.tilled) {
    // Untouched grass: visibly different from prepared soil, so the hoe
    // state reads without waiting for the puff to disappear.
    ctx.fillStyle = PALETTE.grass;
    roundRect(ctx, x, y, w, h, 12);
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.15)';
    roundRect(ctx, x, y + h - 12, w, 12, 6);
    ctx.fill();
    ctx.strokeStyle = PALETTE.grassDark;
    ctx.lineWidth = 2;
    roundRect(ctx, x + 1, y + 1, w - 2, h - 2, 11);
    ctx.stroke();
    // A few grass tufts so the bed reads as lawn, not soil.
    ctx.strokeStyle = '#7FA88B';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 3; i += 1) {
      const tx = x + 16 + cellHash(cell.x * 7 + i, cell.y * 5 + 1) * (w - 32);
      const ty = y + 18 + cellHash(cell.x + i, cell.y + 3) * (h - 36);
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.lineTo(tx - 3, ty - 7);
      ctx.moveTo(tx + 2, ty);
      ctx.lineTo(tx + 4, ty - 8);
      ctx.stroke();
    }
    return;
  }
  const wet = cell.moisture / RULES.moistureMax;
  // Soil darkens with moisture; dry beds stay a warm tan.
  const soil = wet <= 0
    ? PALETTE.soilDry
    : wet < 0.5
      ? '#96684C'
      : wet < 0.85
        ? '#7A5646'
        : PALETTE.soilDamp;
  ctx.fillStyle = soil;
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();
  // Dark lower edge for a shallow bed.
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  roundRect(ctx, x, y + h - 12, w, 12, 6);
  ctx.fill();
  ctx.strokeStyle = PALETTE.soilEdge;
  ctx.lineWidth = 2;
  roundRect(ctx, x + 1, y + 1, w - 2, h - 2, 11);
  ctx.stroke();

  // Small irregular clods (stable per cell).
  ctx.fillStyle = 'rgba(0,0,0,0.14)';
  for (let i = 0; i < 4; i += 1) {
    const hx = cellHash(cell.x * 5 + i, cell.y * 3 + 2);
    const cx = x + 10 + hx * (w - 20);
    const cy = y + 12 + cellHash(cell.x + i, cell.y + 9) * (h - 30);
    ctx.beginPath();
    ctx.ellipse(cx, cy, 4 + (i % 2) * 2, 3, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Moisture droplets: the exact amount, readable without colour.
  if (cell.moisture > 0) {
    for (let i = 0; i < cell.moisture; i += 1) {
      const dx = x + w - 16 - i * 11;
      const dy = y + 13;
      ctx.fillStyle = PALETTE.water;
      ctx.beginPath();
      ctx.ellipse(dx, dy, 3.2, 4.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.beginPath();
      ctx.arc(dx - 1, dy - 1.4, 1.1, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Dry growing crop: a small hollow droplet as a thirst cue.
  if (cell.plant && cell.moisture < CROPS[cell.plant.cropId].waterNeed) {
    const crop = CROPS[cell.plant.cropId];
    if (stageOf(cell.plant, crop) !== 'fruiting' && stageOf(cell.plant, crop) !== 'seed') {
      ctx.strokeStyle = 'rgba(128, 216, 208, 0.9)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(x + 14, y + h - 16, 4, 5.2, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}

export function drawCrop(ctx, cell, rect, time) {
  const plant = cell.plant;
  if (!plant) return;
  const crop = CROPS[plant.cropId];
  const stage = stageOf(plant, crop);
  const cx = rect.x + rect.w / 2;
  const baseY = rect.y + rect.h - 12;

  if (stage === 'seed') {
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ctx.beginPath();
    ctx.ellipse(cx, baseY, 13, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = crop.color;
    ctx.beginPath();
    ctx.arc(cx, baseY - 4, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(cx - 1.2, baseY - 5.2, 1.2, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  if (stage === 'sprout') {
    leaf(ctx, cx, baseY - 6, 20, -0.7, PALETTE.leaf);
    leaf(ctx, cx, baseY - 6, 20, -2.4, PALETTE.leafDark);
    ctx.strokeStyle = PALETTE.leafDark;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx, baseY);
    ctx.lineTo(cx, baseY - 12);
    ctx.stroke();
    return;
  }

  // Bush and fruiting share foliage; fruiting adds the crop's fruit.
  const sway = Math.sin(time / 900 + cell.id * 1.3) * 1.5;
  ctx.strokeStyle = PALETTE.leafDark;
  ctx.lineWidth = 3;
  if (crop.id === 'tomato' || crop.id === 'pumpkin') {
    // Vine: a low arch of stems.
    ctx.beginPath();
    ctx.moveTo(cx - 26, baseY);
    ctx.quadraticCurveTo(cx - 8, baseY - 34 + sway, cx + 4, baseY - 12);
    ctx.moveTo(cx + 26, baseY);
    ctx.quadraticCurveTo(cx + 10, baseY - 30 - sway, cx - 2, baseY - 10);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(cx, baseY);
    ctx.lineTo(cx + sway, baseY - 26);
    ctx.stroke();
  }
  leaf(ctx, cx - 6 + sway * 0.4, baseY - 16, 22, -0.9, PALETTE.leaf);
  leaf(ctx, cx + 6 + sway * 0.4, baseY - 14, 22, -2.2, PALETTE.leafDark);
  leaf(ctx, cx + sway * 0.4, baseY - 22, 20, -1.5, PALETTE.leaf);

  if (stage !== 'fruiting') return;

  if (crop.id === 'radish') {
    for (const [dx, dy] of [[-12, -8], [8, -6], [0, -2]]) {
      ctx.fillStyle = crop.color;
      ctx.beginPath();
      ctx.arc(cx + dx, baseY + dy, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath();
      ctx.arc(cx + dx - 2.5, baseY + dy - 2.5, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (crop.id === 'tomato') {
    for (const [dx, dy] of [[-16, -14], [10, -20], [2, -6]]) {
      ctx.fillStyle = crop.color;
      ctx.beginPath();
      ctx.arc(cx + dx, baseY + dy, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#F8D9A0';
      ctx.beginPath();
      ctx.arc(cx + dx - 2, baseY + dy - 2, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (crop.id === 'pumpkin') {
    ctx.fillStyle = crop.color;
    ctx.beginPath();
    ctx.ellipse(cx, baseY - 12, 20, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#B45A28';
    ctx.lineWidth = 1.6;
    for (const off of [-8, 0, 8]) {
      ctx.beginPath();
      ctx.ellipse(cx + off, baseY - 12, 4, 12, 0, -0.5, 0.5);
      ctx.stroke();
    }
    ctx.strokeStyle = PALETTE.leafDark;
    ctx.beginPath();
    ctx.moveTo(cx, baseY - 25);
    ctx.quadraticCurveTo(cx + 4, baseY - 32, cx + 8, baseY - 28);
    ctx.stroke();
  } else if (crop.id === 'sunflower') {
    const fx = cx + sway;
    const fy = baseY - 34;
    ctx.fillStyle = crop.color;
    for (let i = 0; i < 10; i += 1) {
      const a = (i / 10) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(fx + Math.cos(a) * 12, fy + Math.sin(a) * 12, 6, 3.4, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#7A4A22';
    ctx.beginPath();
    ctx.arc(fx, fy, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#C98F3D';
    for (let i = 0; i < 5; i += 1) {
      ctx.beginPath();
      ctx.arc(fx - 3 + (i % 3) * 3, fy - 2 + Math.floor(i / 3) * 4, 1, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (crop.id === 'moonberry') {
    for (const [dx, dy] of [[-14, -10], [-2, -18], [12, -8], [4, -2]]) {
      ctx.fillStyle = crop.color;
      ctx.beginPath();
      ctx.arc(cx + dx, baseY + dy, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.beginPath();
      ctx.arc(cx + dx - 1.6, baseY + dy - 1.6, 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Ready crops get a restrained cream sparkle.
  const tw = 0.5 + 0.5 * Math.sin(time / 450 + cell.id * 2.2);
  ctx.fillStyle = `rgba(245, 233, 201, ${0.35 + 0.45 * tw})`;
  ctx.beginPath();
  ctx.moveTo(cx + 24, baseY - 34);
  ctx.lineTo(cx + 26.5, baseY - 28);
  ctx.lineTo(cx + 32, baseY - 26);
  ctx.lineTo(cx + 26.5, baseY - 24);
  ctx.lineTo(cx + 24, baseY - 18);
  ctx.lineTo(cx + 21.5, baseY - 24);
  ctx.lineTo(cx + 16, baseY - 26);
  ctx.lineTo(cx + 21.5, baseY - 28);
  ctx.closePath();
  ctx.fill();
}

/** The gardener: a small figure holding the watering can, drawn at (x, y) = feet. */
export function drawGardener(ctx, x, y, tilt, time) {
  // Straw hat.
  ctx.fillStyle = '#E8C86A';
  ctx.beginPath();
  ctx.ellipse(x, y - 52, 15, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#D9B44A';
  ctx.beginPath();
  ctx.arc(x, y - 54, 8, Math.PI, 0);
  ctx.fill();
  // Head and body.
  ctx.fillStyle = '#E8B98F';
  ctx.beginPath();
  ctx.arc(x, y - 44, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7A9B6E';
  roundRect(ctx, x - 9, y - 38, 18, 22, 6);
  ctx.fill();
  // Legs.
  ctx.strokeStyle = '#5A4632';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 4, y - 16);
  ctx.lineTo(x - 6, y);
  ctx.moveTo(x + 4, y - 16);
  ctx.lineTo(x + 7, y);
  ctx.stroke();
  // Arm + can.
  drawWateringCan(ctx, x + 12, y - 30, 1, tilt, time);
}

/** A watering can, drawn centred at (x, y), scaled by `scale`, tilted by `tilt` radians. */
export function drawWateringCan(ctx, x, y, scale, tilt, time) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.scale(scale, scale);
  // Spout.
  ctx.strokeStyle = '#4FB3AC';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-14, -6);
  ctx.lineTo(-30, -16);
  ctx.stroke();
  ctx.fillStyle = '#4FB3AC';
  ctx.beginPath();
  ctx.arc(-31, -17, 4, 0, Math.PI * 2);
  ctx.fill();
  // Body.
  const g = ctx.createLinearGradient(0, -16, 0, 10);
  g.addColorStop(0, '#8FE0D8');
  g.addColorStop(1, '#4FB3AC');
  ctx.fillStyle = g;
  roundRect(ctx, -14, -14, 30, 24, 7);
  ctx.fill();
  ctx.strokeStyle = '#3A8F89';
  ctx.lineWidth = 1.5;
  roundRect(ctx, -14, -14, 30, 24, 7);
  ctx.stroke();
  // Handle.
  ctx.strokeStyle = PALETTE.cream;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(18, -2, 9, -Math.PI / 2, Math.PI / 2);
  ctx.stroke();
  ctx.restore();
}

/** One decorative droplet, used by the frozen play-shot stream. */
export function drawParticle(ctx, p) {
  ctx.fillStyle = p.color ?? PALETTE.water;
  ctx.globalAlpha = p.alpha ?? 1;
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, p.size ?? 3, (p.size ?? 3) * 1.3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}
