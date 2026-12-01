// Glimmergrove — game state: creation, calendar, pricing, growth stages.
// Pure data + derivation; no DOM, no canvas here.

import { CROPS, CROP_ORDER, RULES, SEASONS } from './defs.js';

export function createCell(id, x, y) {
  return { id, x, y, tilled: false, moisture: 0, plant: null };
}

export function emptyDailyStats() {
  return { planted: 0, watered: 0, harvested: 0, harvestValue: 0, byCrop: {} };
}

export function createGame() {
  const cells = [];
  for (let y = 0; y < RULES.rows; y += 1) {
    for (let x = 0; x < RULES.cols; x += 1) {
      cells.push(createCell(y * RULES.cols + x, x, y));
    }
  }
  const harvest = {};
  for (const id of CROP_ORDER) harvest[id] = { count: 0, value: 0 };
  return {
    day: 1, // Absolute day, 1-21.
    phase: 'playing', // playing | summary | complete
    coins: RULES.startCoins,
    cells,
    seeds: { ...RULES.startSeeds },
    harvest,
    selectedTool: 'seeds',
    selectedSeed: 'radish',
    focusCell: 0,
    seasonHarvestValue: [0, 0, 0],
    ribbons: [false, false, false],
    totals: { harvested: 0, harvestValue: 0, coinsEarned: 0 },
    today: emptyDailyStats(),
    summary: null,
  };
}

export function getSeasonIndex(day) {
  return Math.min(SEASONS.length - 1, Math.floor((day - 1) / RULES.daysPerSeason));
}

export function getSeason(state) {
  return SEASONS[getSeasonIndex(state.day)];
}

export function getCalendar(state) {
  const seasonIndex = getSeasonIndex(state.day);
  const seasonDay = ((state.day - 1) % RULES.daysPerSeason) + 1;
  return {
    day: state.day,
    seasonIndex,
    season: SEASONS[seasonIndex],
    seasonDay,
    daysPerSeason: RULES.daysPerSeason,
    daysLeftInSeason: RULES.daysPerSeason - seasonDay,
    daysLeftTotal: RULES.totalDays - state.day,
    totalDays: RULES.totalDays,
  };
}

/** Harvest value is fixed when picked: the current season's family bonus applies. */
export function getHarvestPrice(state, cropId) {
  const crop = CROPS[cropId];
  const season = getSeason(state);
  const boosted = crop.family === season.family;
  return Math.round(crop.sellPrice * (boosted ? RULES.seasonValueMultiplier : 1));
}

export function stageOf(plant, crop) {
  if (!plant) return 'empty';
  if (plant.growth >= crop.growDays) return 'fruiting';
  if (plant.growth === 0) return 'seed';
  if (plant.growth / crop.growDays < 0.5) return 'sprout';
  return 'bush';
}

export function cellAt(state, x, y) {
  if (x < 0 || y < 0 || x >= RULES.cols || y >= RULES.rows) return null;
  return state.cells[y * RULES.cols + x];
}

export function finalScore(state) {
  const ribbons = state.ribbons.filter(Boolean).length;
  return state.totals.harvestValue + ribbons * RULES.ribbonBonus;
}
