// Glimmergrove — night simulation: one Next Day resolves exactly one night.
// The departing season decides growth bonuses and the season goal.

import { CROPS, RULES, SEASONS } from './defs.js';
import { emptyDailyStats, getCalendar, getSeason, stageOf } from './state.js';

export function evaluateSeasonGoal(state, seasonIndex) {
  const season = SEASONS[seasonIndex];
  if (!season || state.ribbons[seasonIndex]) return false;
  if (state.seasonHarvestValue[seasonIndex] >= season.goal) {
    state.ribbons[seasonIndex] = true;
    return true;
  }
  return false;
}

export function buildDaySummary(state, oldCalendar, night, opts = {}) {
  const calendar = getCalendar(state);
  const season = SEASONS[oldCalendar.seasonIndex];
  const seasonEnded = oldCalendar.seasonDay === RULES.daysPerSeason;
  const nextSeason = seasonEnded && oldCalendar.seasonIndex + 1 < SEASONS.length
    ? SEASONS[oldCalendar.seasonIndex + 1]
    : null;
  return {
    kind: opts.final ? 'complete' : 'day',
    dayFinished: oldCalendar.day,
    seasonName: season.name,
    seasonEnded,
    ribbonEarned: night.ribbonEarned,
    ribbon: state.ribbons[oldCalendar.seasonIndex],
    seasonGoal: season.goal,
    seasonValue: state.seasonHarvestValue[oldCalendar.seasonIndex],
    grew: night.grew,
    becameReady: night.becameReady,
    waitingForWater: night.waitingForWater,
    harvestedToday: state.today.harvested,
    harvestValueToday: state.today.harvestValue,
    todayByCrop: { ...state.today.byCrop },
    autoCollected: opts.autoCollected ?? [],
    autoCollectedValue: opts.autoCollectedValue ?? 0,
    nextLabel: opts.final
      ? null
      : seasonEnded
        ? `Next: ${nextSeason.name} · Day 1`
        : `Next: ${season.name} · Day ${oldCalendar.seasonDay + 1}`,
    nextDay: opts.final ? null : state.day + 1,
    finalScore: opts.final ? (state.totals.harvestValue + state.ribbons.filter(Boolean).length * RULES.ribbonBonus) : null,
    totalHarvested: state.totals.harvested,
    totalHarvestValue: state.totals.harvestValue,
    ribbons: [...state.ribbons],
    calendar,
  };
}

export function advanceDay(state) {
  if (state.phase !== 'playing') return null;

  const oldCalendar = getCalendar(state);
  const season = getSeason(state);
  const night = { grew: 0, becameReady: 0, waitingForWater: 0 };

  for (const cell of state.cells) {
    const plant = cell.plant;
    const crop = plant ? CROPS[plant.cropId] : null;
    const growing = plant && plant.growth < crop.growDays;

    if (growing) {
      if (cell.moisture >= crop.waterNeed) {
        cell.moisture -= crop.waterNeed;
        const bonus = crop.family === season.family ? RULES.seasonGrowthBonus : 0;
        plant.growth = Math.min(crop.growDays, plant.growth + 1 + bonus);
        night.grew += 1;
        if (plant.growth === crop.growDays) {
          plant.readyDay = state.day + 1;
          night.becameReady += 1;
        }
      } else {
        night.waitingForWater += 1;
      }
    }

    // Extra evaporation only on empty or mature beds; growing plants already
    // spend their defined nightly water budget.
    if (!growing) {
      cell.moisture = Math.max(0, cell.moisture - 1);
    }
  }

  const ribbonEarned = evaluateSeasonGoal(state, oldCalendar.seasonIndex);
  night.ribbonEarned = ribbonEarned;

  const isFinal = state.day === RULES.totalDays;
  let autoCollected = [];
  let autoCollectedValue = 0;
  if (isFinal) {
    // The final night's ready crops are gathered before the score is set.
    for (const cell of state.cells) {
      const plant = cell.plant;
      if (!plant) continue;
      const crop = CROPS[plant.cropId];
      if (stageOf(plant, crop) !== 'fruiting') continue;
      const value = Math.round(crop.sellPrice * (crop.family === season.family ? RULES.seasonValueMultiplier : 1));
      state.harvest[plant.cropId].count += 1;
      state.harvest[plant.cropId].value += value;
      state.seasonHarvestValue[oldCalendar.seasonIndex] += value;
      state.totals.harvested += 1;
      state.totals.harvestValue += value;
      autoCollected.push({ cropId: plant.cropId, value });
      autoCollectedValue += value;
      cell.plant = null;
    }
    // A last-night ribbon can still be earned by the auto-collection.
    const lateRibbon = evaluateSeasonGoal(state, oldCalendar.seasonIndex);
    night.ribbonEarned = night.ribbonEarned || lateRibbon;
  }

  state.summary = buildDaySummary(state, oldCalendar, night, {
    final: isFinal,
    autoCollected,
    autoCollectedValue,
  });
  state.today = emptyDailyStats();

  if (isFinal) {
    state.phase = 'complete';
  } else {
    state.day += 1;
    state.phase = 'summary';
  }

  return state.summary;
}
