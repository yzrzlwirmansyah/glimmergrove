// Glimmergrove — canvas rendering for the garden. Rendering never changes state.

import { PALETTE, RULES } from './defs.js';
import { drawBackdrop, drawBed, drawCrop, drawGardener, drawLantern, roundRect } from './art.js';
import { drawEffects } from './effects.js';

export const CANVAS_W = 760;
export const CANVAS_H = 540;

export function getLayout() {
  const cellW = 116;
  const cellH = 98;
  const gap = 6;
  const originX = 17;
  const originY = 13;
  return {
    originX, originY, cellW, cellH, gap,
    cols: RULES.cols, rows: RULES.rows,
    width: CANVAS_W, height: CANVAS_H,
  };
}

export function cellRect(layout, cell) {
  return {
    x: layout.originX + cell.x * (layout.cellW + layout.gap),
    y: layout.originY + cell.y * (layout.cellH + layout.gap),
    w: layout.cellW,
    h: layout.cellH,
  };
}

export function cellCenter(layout, cell) {
  const r = cellRect(layout, cell);
  return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
}

/** World (canvas) point -> cell, or null when outside the beds. */
export function pointToCell(layout, px, py) {
  for (let y = 0; y < layout.rows; y += 1) {
    for (let x = 0; x < layout.cols; x += 1) {
      const r = {
        x: layout.originX + x * (layout.cellW + layout.gap),
        y: layout.originY + y * (layout.cellH + layout.gap),
        w: layout.cellW, h: layout.cellH,
      };
      if (px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h) {
        return y * layout.cols + x;
      }
    }
  }
  return null;
}

function drawSteppingStones(ctx, layout) {
  ctx.fillStyle = 'rgba(245, 233, 201, 0.16)';
  const stones = [
    [layout.originX - 2, 250], [layout.originX - 2, 330], [layout.originX - 2, 410],
  ];
  for (const [x, y] of stones) {
    ctx.beginPath();
    ctx.ellipse(x + 4, y, 7, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawWaterStream(ctx, fromX, fromY, toX, toY, time) {
  // A short curved turquoise stream from the spout to the bed.
  ctx.strokeStyle = PALETTE.water;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(fromX, fromY);
  ctx.quadraticCurveTo((fromX + toX) / 2 - 6, (fromY + toY) / 2 - 10, toX, toY);
  ctx.stroke();
  // Fixed droplets along the arc.
  for (let i = 1; i <= 3; i += 1) {
    const t = i / 4;
    const mx = (1 - t) * (1 - t) * fromX + 2 * (1 - t) * t * ((fromX + toX) / 2 - 6) + t * t * toX;
    const my = (1 - t) * (1 - t) * fromY + 2 * (1 - t) * t * ((fromY + toY) / 2 - 10) + t * t * toY;
    const wobble = Math.sin(time / 200 + i * 2) * 1.5;
    ctx.fillStyle = PALETTE.water;
    ctx.beginPath();
    ctx.ellipse(mx + wobble, my, 3, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function renderFrame(ctx, state, view) {
  const layout = getLayout();
  const time = view.frozen ? view.renderTime : view.time;
  const pointer = view.pointer ?? null;

  drawBackdrop(ctx, CANVAS_W, CANVAS_H, time);
  drawLantern(ctx, 30, 40, time);
  drawLantern(ctx, CANVAS_W - 30, 40, time);
  drawSteppingStones(ctx, layout);

  // Beds, then crops on top.
  for (const cell of state.cells) {
    drawBed(ctx, cell, cellRect(layout, cell), time);
  }
  for (const cell of state.cells) {
    drawCrop(ctx, cell, cellRect(layout, cell), time);
  }

  // Hover + keyboard-focus outlines.
  const focusId = state.focusCell;
  if (view.hoverCell != null && state.cells[view.hoverCell]) {
    const r = cellRect(layout, state.cells[view.hoverCell]);
    ctx.strokeStyle = 'rgba(245, 233, 201, 0.85)';
    ctx.lineWidth = 2.5;
    roundRect(ctx, r.x - 3, r.y - 3, r.w + 6, r.h + 6, 14);
    ctx.stroke();
  }
  if (state.cells[focusId]) {
    const r = cellRect(layout, state.cells[focusId]);
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 2.5;
    ctx.setLineDash([7, 5]);
    roundRect(ctx, r.x - 3, r.y - 3, r.w + 6, r.h + 6, 14);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // The gardener with the watering can: follows the pointer while the can is
  // selected, otherwise stands by the focused bed. Keyboard focus moves the can.
  const tool = state.selectedTool;
  let gardenerPos = null;
  if (tool === 'can') {
    if (pointer) gardenerPos = { x: pointer.x, y: pointer.y + 14 };
    else if (state.cells[focusId]) {
      const c = cellCenter(layout, state.cells[focusId]);
      gardenerPos = { x: c.x - 46, y: c.y + 40 };
    }
  } else if (tool === 'basket' || tool === 'seeds' || tool === 'hoe') {
    // A smaller can rests by the gardener's side so the tool is always visible.
    if (state.cells[focusId]) {
      const c = cellCenter(layout, state.cells[focusId]);
      gardenerPos = { x: c.x - 52, y: c.y + 42 };
    }
  }
  if (gardenerPos) {
    const tilt = view.watering ? -0.55 : (tool === 'can' ? -0.12 : 0);
    drawGardener(ctx, gardenerPos.x, gardenerPos.y, tilt, time);
  }

  // Watering stream: live gesture or a frozen staged one.
  if (view.watering && state.cells[view.watering.cellId]) {
    const target = cellCenter(layout, state.cells[view.watering.cellId]);
    const spout = gardenerPos
      ? { x: gardenerPos.x - 16, y: gardenerPos.y - 44 }
      : { x: target.x - 40, y: target.y - 30 };
    drawWaterStream(ctx, spout.x, spout.y, target.x, target.y - 6, time);
  }

  // Staged frozen droplets (play shot) drawn exactly where the preset put them.
  if (view.stagedParticles) {
    for (const p of view.stagedParticles) {
      ctx.fillStyle = p.color ?? PALETTE.water;
      ctx.globalAlpha = p.alpha ?? 1;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, p.size ?? 3, (p.size ?? 3) * 1.35, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  if (view.effects) drawEffects(ctx, view.effects);

  // A small legend strip at the bottom of the canvas: moisture key.
  ctx.fillStyle = 'rgba(18, 46, 43, 0.55)';
  roundRect(ctx, CANVAS_W - 218, CANVAS_H - 26, 204, 18, 9);
  ctx.fill();
  ctx.fillStyle = PALETTE.water;
  ctx.beginPath();
  ctx.ellipse(CANVAS_W - 206, CANVAS_H - 17, 3, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.cream;
  ctx.font = '12px system-ui, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText('droplets = stored water (0–4)', CANVAS_W - 196, CANVAS_H - 16);
}
