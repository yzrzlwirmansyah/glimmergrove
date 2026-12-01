// Glimmergrove — deterministic screenshot presets (?shot=start|play|end&seed=1).
// Staging builds state directly; nothing here runs a second simulation.
// Screenshot mode freezes decorative animation time and suppresses hover
// changes until the first real interaction.

import { CROPS, RULES } from './defs.js';
import { createGame, getCalendar } from './state.js';

export function readShotParams(search) {
  const params = new URLSearchParams(search);
  const shot = params.get('shot');
  const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
  return {
    shot: shot === 'play' || shot === 'end' ? shot : 'start',
    seed: Number.isInteger(seedParam) ? seedParam : 1,
  };
}

/** A tiny seeded generator so staged decoration is identical every run. */
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function plantAt(state, x, y, cropId, growth, moisture = 2, tilled = true) {
  const cell = state.cells[y * RULES.cols + x];
  cell.tilled = tilled;
  cell.moisture = moisture;
  cell.plant = { cropId, growth, plantedDay: state.day - 1, readyDay: null };
  const crop = CROPS[cropId];
  if (growth >= crop.growDays) cell.plant.readyDay = state.day;
  return cell;
}

function stageGarden(state) {
  // Suncrest, day 3 (season day 3 of 7): 24 planted beds, crops at several stages.
  state.day = 10; // Suncrest day 3 (days 8-14).
  state.coins = 73;
  state.seeds = { radish: 4, tomato: 2, pumpkin: 1, sunflower: 5, moonberry: 3 };
  state.harvest = {
    radish: { count: 4, value: 40 },
    tomato: { count: 2, value: 46 },
    pumpkin: { count: 0, value: 0 },
    sunflower: { count: 3, value: 45 },
    moonberry: { count: 0, value: 0 },
  };
  // One ledger for every number: unsold 131 (40 + 46 + 45) + sold 55
  // (1 pumpkin 40 + 1 sunflower 15) = lifetime 186. Dewwake 85 (radish 40
  // + sunflower 45) and Suncrest 101 (tomato 46 + pumpkin 40 + sunflower 15).
  state.seasonHarvestValue = [85, 101, 0];
  state.ribbons = [true, false, false];
  state.totals = { harvested: 11, harvestValue: 186, coinsEarned: 55 };
  state.selectedTool = 'can';
  state.selectedSeed = 'moonberry';

  const rnd = mulberry32(1);
  // Row 0: ready tomatoes + a pumpkin, damp soil.
  plantAt(state, 0, 0, 'tomato', 4, 3);
  plantAt(state, 1, 0, 'tomato', 4, 2);
  plantAt(state, 2, 0, 'pumpkin', 6, 4);
  plantAt(state, 3, 0, 'tomato', 3, 2);
  plantAt(state, 4, 0, 'sunflower', 4, 1);
  plantAt(state, 5, 0, 'moonberry', 4, 3);
  // Row 1: radish sprouts + fresh seed mounds.
  plantAt(state, 0, 1, 'radish', 1, 2);
  plantAt(state, 1, 1, 'radish', 1, 1);
  plantAt(state, 2, 1, 'radish', 0, 2);
  plantAt(state, 3, 1, 'radish', 0, 0);
  plantAt(state, 4, 1, 'sunflower', 2, 2);
  plantAt(state, 5, 1, 'moonberry', 2, 1);
  // Row 2: bush-stage sunflowers and moonberries, mixed damp/dry.
  plantAt(state, 0, 2, 'sunflower', 3, 2);
  plantAt(state, 1, 2, 'sunflower', 2, 0);
  plantAt(state, 2, 2, 'moonberry', 3, 2);
  plantAt(state, 3, 2, 'pumpkin', 4, 3);
  plantAt(state, 4, 2, 'tomato', 2, 1);
  plantAt(state, 5, 2, 'tomato', 4, 2);
  // Row 3: more growth stages; one empty prepared bed (the can's target).
  plantAt(state, 0, 3, 'pumpkin', 5, 2);
  plantAt(state, 1, 3, 'radish', 1, 3);
  plantAt(state, 2, 3, 'sunflower', 3, 1);
  plantAt(state, 3, 3, 'moonberry', 4, 2);
  plantAt(state, 4, 3, 'tomato', 1, 0);
  const openBed = state.cells[3 * RULES.cols + 5];
  openBed.tilled = true;
  openBed.moisture = 1;
  openBed.plant = null;
  // Row 4: a quieter row — two crops, three prepared-but-empty beds.
  plantAt(state, 0, 4, 'radish', 0, 2);
  plantAt(state, 1, 4, 'moonberry', 1, 2);
  for (const x of [2, 3, 4]) {
    const cell = state.cells[4 * RULES.cols + x];
    cell.tilled = true;
    cell.moisture = Math.floor(rnd() * 3);
  }
  // One untouched grass corner for contrast.
  state.cells[4 * RULES.cols + 5].tilled = false;
  state.cells[4 * RULES.cols + 5].moisture = 0;

  state.focusCell = 3 * RULES.cols + 5; // the open bed, where the can hovers.
  return openBed;
}

/**
 * Stage the named preset and return presentation overrides for main.js:
 * frozen render time, pointer position, staged particles, and the summary to show.
 */
export function applyShotPreset(state, params) {
  const presentation = {
    frozen: true,
    renderTime: 1800,
    pointer: null,
    stagedParticles: [],
    watering: null,
    ready: true,
  };

  if (params.shot === 'play') {
    stageGarden(state);
    // The can tilts over a moonberry bed: target the bush-stage moonberry at (2,2).
    const target = state.cells[2 * RULES.cols + 2];
    state.focusCell = target.id;
    state.selectedSeed = 'moonberry';
    presentation.pointer = { x: 330, y: 300 };
    presentation.watering = { cellId: target.id };
    // Frozen droplets along the stream arc + wet soil on the target.
    target.moisture = 4;
    presentation.stagedParticles = [
      { x: 296, y: 268, size: 3, alpha: 0.95 },
      { x: 306, y: 282, size: 2.6, alpha: 0.9 },
      { x: 316, y: 296, size: 3, alpha: 0.95 },
      { x: 326, y: 308, size: 2.4, alpha: 0.85 },
      { x: 300, y: 276, size: 2.2, alpha: 0.8 },
      { x: 318, y: 300, size: 2.2, alpha: 0.8 },
    ];
    return presentation;
  }

  if (params.shot === 'end') {
    stageGarden(state);
    // Suncrest day 7 summary: seven crops harvested today, ribbon earned.
    state.day = 14; // Suncrest day 7.
    // Same one-ledger rule: unsold 278 (48 + 115 + 40 + 75) + sold 95
    // (3 tomatoes 69 + 1 moonberry 26) = lifetime 373. Dewwake 254 and
    // Suncrest 119 (today's 96 + 23 earlier in the season).
    state.seasonHarvestValue = [254, 119, 0];
    state.ribbons = [true, true, false];
    state.totals = { harvested: 21, harvestValue: 373, coinsEarned: 95 };
    state.harvest = {
      radish: { count: 6, value: 48 },
      tomato: { count: 5, value: 115 },
      pumpkin: { count: 1, value: 40 },
      sunflower: { count: 5, value: 75 },
      moonberry: { count: 0, value: 0 },
    };
    const calendar = getCalendar(state);
    state.phase = 'summary';
    state.summary = {
      kind: 'day',
      dayFinished: 14,
      seasonName: 'Suncrest',
      seasonEnded: true,
      ribbonEarned: true,
      ribbon: true,
      seasonGoal: 110,
      seasonValue: 119,
      grew: 6,
      becameReady: 3,
      waitingForWater: 1,
      harvestedToday: 7,
      harvestValueToday: 96,
      // Today's 7 crops: 4 radish (32) + 1 tomato (23) + 1 sunflower (15)
      // + 1 moonberry (26) = 96.
      todayByCrop: { radish: 4, tomato: 1, pumpkin: 0, sunflower: 1, moonberry: 1 },
      autoCollected: [],
      autoCollectedValue: 0,
      nextLabel: 'Next: Lanternfall · Day 1',
      nextDay: 15,
      finalScore: null,
      totalHarvested: 21,
      totalHarvestValue: 373,
      ribbons: [true, true, false],
      calendar,
    };
    // Playable state resumes in Lanternfall, exactly as advanceDay() does:
    // the summary above still describes the finished Suncrest day 7.
    state.day = 15;
    presentation.pointer = { x: 560, y: 430 };
    return presentation;
  }

  // Default: start (cover).
  stageGarden(state);
  presentation.pointer = { x: 540, y: 420 };
  return presentation;
}

export function freshShotState(params) {
  const state = createGame();
  const presentation = applyShotPreset(state, params);
  return { state, presentation };
}
