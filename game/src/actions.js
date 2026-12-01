// Glimmergrove — player actions: tools, seeds, shop, harvest, summary.
// Actions never touch the DOM; they return a result object main.js turns into
// effects and announcements. Invalid actions explain themselves.

import { CROPS, RULES } from './defs.js';
import { getHarvestPrice, getCalendar, stageOf } from './state.js';

export function selectTool(state, toolId) {
  if (state.phase !== 'playing') return { changed: false, message: '' };
  if (!['hoe', 'seeds', 'can', 'basket'].includes(toolId)) return { changed: false, message: '' };
  state.selectedTool = toolId;
  return { changed: true, message: '' };
}

export function selectSeed(state, cropId) {
  if (state.phase !== 'playing') return { changed: false, message: '' };
  if (!CROPS[cropId]) return { changed: false, message: '' };
  state.selectedSeed = cropId;
  state.selectedTool = 'seeds';
  return { changed: true, message: `${CROPS[cropId].name} selected.` };
}

export function cycleSeed(state, direction) {
  const ids = Object.keys(CROPS);
  const index = ids.indexOf(state.selectedSeed);
  const next = ids[(index + direction + ids.length) % ids.length];
  return selectSeed(state, next);
}

function collectCrop(state, cell, seasonIndex) {
  const cropId = cell.plant.cropId;
  const unitValue = getHarvestPrice(state, cropId);
  state.harvest[cropId].count += 1;
  state.harvest[cropId].value += unitValue;
  state.seasonHarvestValue[seasonIndex] += unitValue;
  state.totals.harvested += 1;
  state.totals.harvestValue += unitValue;
  state.today.harvested += 1;
  state.today.harvestValue += unitValue;
  state.today.byCrop[cropId] = (state.today.byCrop[cropId] ?? 0) + 1;
  cell.plant = null;
  return unitValue;
}

export function useTool(state, cellId) {
  if (state.phase !== 'playing') return { changed: false, message: 'Finish the summary first.' };
  const cell = state.cells[cellId];
  if (!cell) return { changed: false, message: '' };
  state.focusCell = cellId;
  const tool = state.selectedTool;

  if (tool === 'hoe') {
    if (cell.tilled) return { changed: false, message: 'That bed is already prepared.' };
    cell.tilled = true;
    return { changed: true, effect: 'hoe', cellId, message: 'Bed prepared.' };
  }

  if (tool === 'seeds') {
    if (!cell.tilled) return { changed: false, message: 'Hoe the grass first to prepare a bed.' };
    if (cell.plant) return { changed: false, message: 'Something is already growing there.' };
    const cropId = state.selectedSeed;
    const crop = CROPS[cropId];
    if (state.seeds[cropId] <= 0) return { changed: false, message: `No ${crop.name} seeds left — buy more in the shop.` };
    state.seeds[cropId] -= 1;
    cell.plant = { cropId, growth: 0, plantedDay: state.day, readyDay: null };
    state.today.planted += 1;
    return { changed: true, effect: 'plant', cellId, message: `${crop.name} planted.` };
  }

  if (tool === 'can') {
    if (!cell.tilled) return { changed: false, message: 'Water only works on prepared beds.' };
    if (cell.moisture >= RULES.moistureMax) return { changed: false, message: 'That soil is already soaked.' };
    cell.moisture = Math.min(RULES.moistureMax, cell.moisture + RULES.canWater);
    state.today.watered += 1;
    return { changed: true, effect: 'water', cellId, message: 'Soil watered.' };
  }

  if (tool === 'basket') {
    if (!cell.plant) return { changed: false, message: 'Nothing to harvest there.' };
    const crop = CROPS[cell.plant.cropId];
    if (stageOf(cell.plant, crop) !== 'fruiting') {
      return { changed: false, message: `${crop.name} is not ready yet — ${crop.growDays - cell.plant.growth} more growth to go.` };
    }
    const calendar = getCalendar(state);
    const cropId = cell.plant.cropId;
    const value = collectCrop(state, cell, calendar.seasonIndex);
    return { changed: true, effect: 'harvest', cellId, cropId, message: `${crop.name} harvested — ${value} harvest value.` };
  }

  return { changed: false, message: '' };
}

export function buySeeds(state, cropId, count = 1) {
  if (state.phase !== 'playing') return { changed: false, message: 'Finish the summary first.' };
  const crop = CROPS[cropId];
  if (!crop) return { changed: false, message: '' };
  const cost = crop.seedCost * count;
  if (state.coins < cost) return { changed: false, message: `Not enough coins — ${count} ${crop.name} seed${count === 1 ? '' : 's'} cost${count === 1 ? 's' : ''} ${cost}.` };
  state.coins -= cost;
  state.seeds[cropId] += count;
  return { changed: true, effect: 'buy', message: `Bought ${count} ${crop.name} seed${count === 1 ? '' : 's'} for ${cost} coins.` };
}

export function sellHarvest(state, cropId) {
  if (state.phase !== 'playing') return { changed: false, message: 'Finish the summary first.' };
  const entry = state.harvest[cropId];
  if (!entry || entry.count === 0) return { changed: false, message: 'Nothing of that crop to sell yet.' };
  const value = entry.value;
  state.coins += value;
  state.totals.coinsEarned += value;
  entry.count = 0;
  entry.value = 0;
  return { changed: true, effect: 'sell', message: `Sold the ${CROPS[cropId].name} harvest for ${value} coins.` };
}

export function dismissSummary(state) {
  if (state.phase === 'summary') {
    state.summary = null;
    state.phase = 'playing';
    return { changed: true, message: 'Back to the garden.' };
  }
  if (state.phase === 'complete') {
    // The finished garden stays read-only; only the overlay goes away.
    state.summary = null;
    return { changed: true, message: 'Admiring the garden.' };
  }
  return { changed: false, message: '' };
}
