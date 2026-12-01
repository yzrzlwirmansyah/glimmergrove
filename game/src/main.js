// Glimmergrove — boot, wiring, animation loop.
// Screenshot presets load before the first render; the first real interaction
// clears the presentation freeze and resumes normal play.

import { createGame } from './state.js';
import { advanceDay } from './day.js';
import { buySeeds, cycleSeed, dismissSummary, selectSeed, selectTool, sellHarvest, useTool } from './actions.js';
import { bindInput } from './input.js';
import { CANVAS_H, CANVAS_W, cellCenter, getLayout, renderFrame } from './render.js';
import { createEffects, emitHarvest, emitPuff, emitWater, updateEffects } from './effects.js';
import { announce, bindUI, showSummary, syncUI } from './ui.js';
import { applyShotPreset, readShotParams } from './shots.js';
import { CROPS, RULES } from './defs.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

// Scale the canvas for crisp drawing on high-DPI screens.
const dpr = Math.min(2, window.devicePixelRatio || 1);
canvas.width = CANVAS_W * dpr;
canvas.height = CANVAS_H * dpr;
ctx.scale(dpr, dpr);

const params = readShotParams(window.location.search);
const shotMode = new URLSearchParams(window.location.search).has('shot');

let state = createGame();
let presentation = null;
if (shotMode) {
  presentation = applyShotPreset(state, params);
}
let frozen = Boolean(presentation?.frozen);
let frozenPointer = presentation?.pointer ?? null;
let stagedParticles = presentation?.stagedParticles ?? [];
let stagedWatering = presentation?.watering ?? null;

const effects = createEffects();
const ui = bindUI(state, {
  onSelectTool: (toolId) => {
    clearFreeze();
    const res = selectTool(state, toolId);
    if (res.message) announce(ui, res.message);
    refresh();
  },
  onSelectSeed: (cropId) => {
    clearFreeze();
    const res = selectSeed(state, cropId);
    if (res.message) announce(ui, res.message);
    refresh();
  },
  onBuy: (cropId) => {
    clearFreeze();
    const res = buySeeds(state, cropId);
    if (res.message) announce(ui, res.message);
    refresh();
  },
  onSell: (cropId) => {
    clearFreeze();
    const res = sellHarvest(state, cropId);
    if (res.message) announce(ui, res.message);
    refresh();
  },
  onNextDay: () => {
    clearFreeze();
    const summary = advanceDay(state);
    if (summary) {
      announce(ui, summary.kind === 'complete'
        ? `Garden complete! Final score ${summary.finalScore}.`
        : `Day ${summary.dayFinished} done. ${summary.nextLabel ?? ''}`);
    }
    refresh();
  },
  onDismissSummary: () => {
    clearFreeze();
    dismissSummary(state);
    refresh();
  },
  onRestart: () => {
    clearFreeze();
    state = createGame();
    effects.list = [];
    announce(ui, 'A fresh garden. Dewwake, day 1.');
    refresh();
  },
});

let pointer = frozenPointer;
let hoverCell = null;
let watering = stagedWatering;
let lastFrame = performance.now();

function clearFreeze() {
  if (!frozen) return;
  frozen = false;
  stagedParticles = [];
  stagedWatering = null;
  watering = null;
  pointer = null;
  document.documentElement.dataset.ready = 'true';
}

function refresh() {
  syncUI(ui, state);
  showSummary(ui, state);
  drawNow();
}

function drawNow(now = performance.now()) {
  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
  renderFrame(ctx, state, {
    time: now,
    frozen,
    renderTime: presentation?.renderTime ?? 1800,
    pointer,
    hoverCell: frozen ? null : hoverCell,
    effects,
    watering,
    stagedParticles: frozen ? stagedParticles : [],
  });
}

function applyResult(res, cellId) {
  if (!res.changed) {
    if (res.message) announce(ui, res.message);
    return;
  }
  const layout = getLayout();
  const cell = state.cells[cellId];
  const centre = cell ? cellCenter(layout, cell) : { x: CANVAS_W / 2, y: CANVAS_H / 2 };
  if (res.effect === 'water') {
    emitWater(effects, centre.x, centre.y - 20);
    watering = { cellId };
    window.setTimeout(() => { watering = null; }, 450);
  } else if (res.effect === 'harvest') {
    const crop = CROPS[res.cropId] ?? CROPS.radish;
    emitHarvest(effects, centre.x, centre.y - 20, crop.color);
  } else if (res.effect === 'plant') {
    emitPuff(effects, centre.x, centre.y);
  } else if (res.effect === 'hoe') {
    emitPuff(effects, centre.x, centre.y);
  }
  if (res.message) announce(ui, res.message);
  refresh();
}

bindInput(canvas, {
  onPointerMove: (point, cellId) => {
    if (frozen) return; // Suppress hover changes until first interaction.
    pointer = point;
    hoverCell = cellId;
    if (cellId != null && cellId !== state.focusCell) {
      state.focusCell = cellId;
      refresh(); // Keep the bed's description in step with the highlight.
    }
  },
  onPointerDown: (point, cellId) => {
    clearFreeze();
    pointer = point;
    if (cellId == null) return;
    state.focusCell = cellId;
    const res = useTool(state, cellId);
    if (state.selectedTool === 'can' && res.changed) watering = { cellId };
    applyResult(res, cellId);
  },
  onPointerUp: () => { /* watering stream fades on its own timer */ },
  onWaterDrag: (cellId) => {
    if (state.selectedTool !== 'can') return;
    const res = useTool(state, cellId);
    if (res.changed) watering = { cellId };
    applyResult(res, cellId);
  },
  onKey: (event) => {
    const key = event.key;
    if (key >= '1' && key <= '4') {
      clearFreeze();
      const tool = ['hoe', 'seeds', 'can', 'basket'][Number(key) - 1];
      selectTool(state, tool);
      refresh();
      return true;
    }
    if (key === 'q' || key === 'Q') { clearFreeze(); cycleSeed(state, -1); refresh(); return true; }
    if (key === 'e' || key === 'E') { clearFreeze(); cycleSeed(state, 1); refresh(); return true; }
    if (key === 'n' || key === 'N') {
      if (state.phase !== 'playing') return false;
      clearFreeze();
      advanceDay(state);
      refresh();
      return true;
    }
    if (key === 'Escape') {
      if (state.phase === 'summary') { clearFreeze(); dismissSummary(state); refresh(); return true; }
      return false;
    }
    if (key === ' ' || key === 'Enter') {
      if (state.phase !== 'playing') return false;
      clearFreeze();
      const res = useTool(state, state.focusCell);
      applyResult(res, state.focusCell);
      return true;
    }
    const arrows = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    if (arrows[key]) {
      clearFreeze();
      const [dx, dy] = arrows[key];
      const cell = state.cells[state.focusCell];
      const nx = Math.max(0, Math.min(RULES.cols - 1, cell.x + dx));
      const ny = Math.max(0, Math.min(RULES.rows - 1, cell.y + dy));
      state.focusCell = ny * RULES.cols + nx;
      refresh();
      return true;
    }
    return false;
  },
});

// Fit the 1280x800 stage to the window while keeping its proportions.
function fitStage() {
  const stage = document.getElementById('stage');
  const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 800);
  stage.style.transform = `translate(-50%, -50%) scale(${scale})`;
}
window.addEventListener('resize', fitStage);
fitStage();

function frame(now) {
  const dt = Math.min(0.1, (now - lastFrame) / 1000);
  lastFrame = now;
  if (!frozen) updateEffects(effects, dt);
  drawNow(now);
  requestAnimationFrame(frame);
}

refresh();
requestAnimationFrame(frame);

// In screenshot mode the frame is already staged; mark ready after two paints.
if (shotMode) {
  let painted = 0;
  const markReady = () => {
    painted += 1;
    if (painted >= 2) document.documentElement.dataset.ready = 'true';
    else requestAnimationFrame(markReady);
  };
  requestAnimationFrame(markReady);
} else {
  document.documentElement.dataset.ready = 'true';
}
