// Glimmergrove — DOM UI: header, inventory panel, toolbelt, summary dialog.
// The canvas draws the garden; everything clickable is a real HTML button.

import { CROPS, CROP_ORDER, FAMILY_NAMES, RULES, SEASONS, TOOLS } from './defs.js';
import { getCalendar, stageOf } from './state.js';

function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text != null) node.textContent = text;
  return node;
}

export function bindUI(state, callbacks) {
  const ui = {
    coins: document.getElementById('coins'),
    seasonName: document.getElementById('season-name'),
    seasonBlurb: document.getElementById('season-blurb'),
    calendar: document.getElementById('calendar'),
    goalLabel: document.getElementById('goal-label'),
    goalFill: document.getElementById('goal-fill'),
    inventory: document.getElementById('inventory'),
    hint: document.getElementById('hint'),
    nextDay: document.getElementById('next-day'),
    summary: document.getElementById('summary'),
    summaryBody: document.getElementById('summary-body'),
    summaryBack: document.getElementById('summary-back'),
    summaryAgain: document.getElementById('summary-again'),
    status: document.getElementById('status'),
    toolButtons: {},
    seedButtons: {},
    rowRefs: {},
  };

  // Toolbelt.
  const toolbelt = document.getElementById('toolbelt');
  for (const tool of TOOLS) {
    const btn = el('button', 'tool', `${tool.name}  (${tool.key})`);
    btn.type = 'button';
    btn.dataset.tool = tool.id;
    btn.addEventListener('click', () => callbacks.onSelectTool(tool.id));
    toolbelt.appendChild(btn);
    ui.toolButtons[tool.id] = btn;
  }

  // Seed picker.
  const picker = document.getElementById('seed-picker');
  for (const id of CROP_ORDER) {
    const crop = CROPS[id];
    const btn = el('button', 'seed', crop.name);
    btn.type = 'button';
    btn.dataset.seed = id;
    btn.style.setProperty('--crop-color', crop.color);
    btn.addEventListener('click', () => callbacks.onSelectSeed(id));
    picker.appendChild(btn);
    ui.seedButtons[id] = btn;
  }

  // Inventory rows: one per crop, with seed count, harvest count, stored value,
  // a Buy button and a Sell button.
  for (const id of CROP_ORDER) {
    const crop = CROPS[id];
    const row = el('div', 'crop-row');
    row.dataset.crop = id;
    const dot = el('span', 'crop-dot');
    dot.style.background = crop.color;
    const name = el('span', 'crop-name', crop.name);
    const counts = el('span', 'crop-counts', '');
    const buy = el('button', 'buy', '');
    buy.type = 'button';
    buy.addEventListener('click', () => callbacks.onBuy(id));
    const sell = el('button', 'sell', '');
    sell.type = 'button';
    sell.addEventListener('click', () => callbacks.onSell(id));
    row.append(dot, name, counts, buy, sell);
    ui.inventory.appendChild(row);
    ui.rowRefs[id] = { row, counts, buy, sell };
  }

  ui.nextDay.addEventListener('click', () => callbacks.onNextDay());
  ui.summaryBack.addEventListener('click', () => callbacks.onDismissSummary());
  ui.summaryAgain.addEventListener('click', () => callbacks.onRestart());

  return ui;
}

export function announce(ui, message) {
  if (message) ui.status.textContent = message;
}

export function syncUI(ui, state) {
  const calendar = getCalendar(state);
  const season = calendar.season;

  ui.coins.textContent = `${state.coins} coins`;
  ui.seasonName.textContent = `${season.name} · Day ${calendar.seasonDay} of ${calendar.daysPerSeason}`;
  ui.seasonBlurb.textContent = `${FAMILY_NAMES[season.family]} season — ${season.blurb}`;

  // Calendar: seven dots, filled up to the current season day.
  ui.calendar.innerHTML = '';
  for (let d = 1; d <= RULES.daysPerSeason; d += 1) {
    const dot = el('span', 'cal-dot' + (d <= calendar.seasonDay ? ' done' : '') + (d === calendar.seasonDay ? ' today' : ''));
    dot.textContent = String(d);
    dot.title = `${season.name} day ${d}`;
    ui.calendar.appendChild(dot);
  }

  const seasonValue = state.seasonHarvestValue[calendar.seasonIndex];
  const pct = Math.min(100, Math.round((seasonValue / season.goal) * 100));
  ui.goalLabel.textContent = `Season goal: ${seasonValue} / ${season.goal} harvest value${state.ribbons[calendar.seasonIndex] ? ' · ribbon earned!' : ''}`;
  ui.goalFill.style.width = `${pct}%`;
  ui.goalFill.classList.toggle('met', state.ribbons[calendar.seasonIndex]);

  for (const id of CROP_ORDER) {
    const crop = CROPS[id];
    const ref = ui.rowRefs[id];
    const entry = state.harvest[id];
    ref.counts.textContent = `Seeds ${state.seeds[id]} · Harvest ${entry.count} · worth ${entry.value}`;
    ref.buy.textContent = `Buy seed · ${crop.seedCost}`;
    ref.buy.disabled = state.phase !== 'playing' || state.coins < crop.seedCost;
    ref.sell.textContent = entry.count > 0 ? `Sell · ${entry.value}` : 'Sell';
    ref.sell.disabled = state.phase !== 'playing' || entry.count === 0;
    ref.row.classList.toggle('selected', state.selectedSeed === id && state.selectedTool === 'seeds');
    ref.row.classList.toggle('boosted', crop.family === season.family);
    ref.row.title = `${crop.name} — ${crop.blurb} ${crop.growDays} growth to ripen, needs ${crop.waterNeed} water a night. ${crop.family === season.family ? 'Season boost: grows +1 and sells for 25% more.' : ''}`;
  }

  for (const tool of TOOLS) {
    ui.toolButtons[tool.id].classList.toggle('selected', state.selectedTool === tool.id);
    ui.toolButtons[tool.id].disabled = state.phase !== 'playing';
  }
  for (const id of CROP_ORDER) {
    ui.seedButtons[id].classList.toggle('selected', state.selectedSeed === id);
    ui.seedButtons[id].disabled = state.phase !== 'playing';
  }

  ui.nextDay.disabled = state.phase !== 'playing';
  ui.nextDay.textContent = state.day === RULES.totalDays ? 'Finish Garden' : `Next Day  (Day ${state.day} of ${RULES.totalDays})`;

  // Hint: describe the focused bed in context.
  const cell = state.cells[state.focusCell];
  let hint = TOOLS.find((t) => t.id === state.selectedTool).hint;
  if (cell) {
    if (cell.plant) {
      const crop = CROPS[cell.plant.cropId];
      const stage = stageOf(cell.plant, crop);
      hint += ` Bed ${cell.id + 1}: ${crop.name} — ${stage}${stage === 'fruiting' ? ' (ready!)' : `, ${cell.plant.growth}/${crop.growDays} growth`}, moisture ${cell.moisture}/4, needs ${crop.waterNeed} water/night.`;
    } else if (cell.tilled) {
      hint += ` Bed ${cell.id + 1}: prepared soil, moisture ${cell.moisture}/4.`;
    } else {
      hint += ` Bed ${cell.id + 1}: untouched grass.`;
    }
  }
  ui.hint.textContent = hint;
}

export function showSummary(ui, state) {
  const s = state.summary;
  if (!s) {
    ui.summary.hidden = true;
    return;
  }
  const body = ui.summaryBody;
  body.innerHTML = '';
  const title = el('h2', 'summary-title', s.kind === 'complete' ? 'Glimmergrove complete!' : `${s.seasonName} harvest complete`);
  body.appendChild(title);

  const lines = [];
  if (s.kind === 'complete') {
    lines.push(`Final score: ${s.finalScore} — ${s.totalHarvestValue} harvest value + ${s.ribbons.filter(Boolean).length} season ribbon${s.ribbons.filter(Boolean).length === 1 ? '' : 's'} × 50.`);
    lines.push(`You harvested ${s.totalHarvested} crops over ${RULES.totalDays} days.`);
    if (s.autoCollected.length > 0) {
      const names = s.autoCollected.map((c) => CROPS[c.cropId].name).join(', ');
      lines.push(`The final night gathered ${s.autoCollected.length} ready crop${s.autoCollected.length === 1 ? '' : 's'} (${names}) worth ${s.autoCollectedValue}.`);
    }
  } else {
    lines.push(`Day ${s.dayFinished} is done. ${s.grew} crop${s.grew === 1 ? '' : 's'} grew overnight; ${s.becameReady} became ready.`);
    if (s.waitingForWater > 0) lines.push(`${s.waitingForWater} growing crop${s.waitingForWater === 1 ? ' is' : 's are'} waiting for water.`);
    lines.push(`Today's harvest: ${s.harvestedToday} crop${s.harvestedToday === 1 ? '' : 's'} worth ${s.harvestValueToday}.`);
    lines.push(`Season ${s.seasonName}: ${s.seasonValue} / ${s.seasonGoal} harvest value${s.ribbonEarned ? ' — ribbon earned!' : s.ribbon ? ' — ribbon already earned.' : '.'}`);
    if (s.nextLabel) lines.push(s.nextLabel);
  }
  for (const line of lines) body.appendChild(el('p', 'summary-line', line));

  // Ribbon slots.
  const ribbons = el('div', 'ribbons');
  SEASONS.forEach((season, i) => {
    const slot = el('span', 'ribbon' + (s.ribbons[i] ? ' earned' : ''), `${season.name} ${s.ribbons[i] ? '★' : '☆'}`);
    ribbons.appendChild(slot);
  });
  body.appendChild(ribbons);

  // Crop icons for today's harvest (per-crop counts from the day itself,
  // not the whole unsold basket).
  if (s.kind !== 'complete' && s.harvestedToday > 0) {
    const icons = el('div', 'summary-icons');
    const byCrop = s.todayByCrop ?? {};
    for (const id of CROP_ORDER) {
      if ((byCrop[id] ?? 0) > 0) {
        const chip = el('span', 'summary-chip', `${CROPS[id].name} ×${byCrop[id]}`);
        chip.style.setProperty('--crop-color', CROPS[id].color);
        icons.appendChild(chip);
      }
    }
    body.appendChild(icons);
  }

  ui.summaryBack.textContent = s.kind === 'complete' ? 'Admire the Garden' : 'Back to Garden';
  ui.summaryAgain.hidden = s.kind !== 'complete';
  ui.summary.hidden = false;
}
