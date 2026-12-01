// Glimmergrove — static definitions: crops, seasons, tools, palette, rules.
// No imports. Everything here is data; simulation lives in state.js / actions.js / day.js.

export const PALETTE = {
  grove: '#183B38',
  groveDeep: '#122E2B',
  grass: '#53775B',
  grassDark: '#42624A',
  soilDry: '#A97551',
  soilDamp: '#654A45',
  soilEdge: '#4A342C',
  cream: '#F5E9C9',
  creamDim: '#E3D3A8',
  ink: '#2B2620',
  inkSoft: '#5A5142',
  radish: '#EF8775',
  tomato: '#F5AA50',
  pumpkin: '#D68147',
  sunflower: '#F1CF69',
  moonberry: '#AEA0E8',
  water: '#80D8D0',
  waterDeep: '#4FB3AC',
  gold: '#E8B84B',
  leaf: '#5E8F5A',
  leafDark: '#3F6B3E',
};

export const SEASONS = [
  { id: 'dewwake', name: 'Dewwake', family: 'root', goal: 60, blurb: 'Root crops grow faster and sell for more.' },
  { id: 'suncrest', name: 'Suncrest', family: 'vine', goal: 110, blurb: 'Vine crops grow faster and sell for more.' },
  { id: 'lanternfall', name: 'Lanternfall', family: 'glow', goal: 160, blurb: 'Glow crops grow faster and sell for more.' },
];

// Growth is counted in watered nights. A crop whose family matches the current
// season grows one extra point per watered night and sells for 25% more.
export const CROPS = {
  radish: {
    id: 'radish', name: 'Button Radish', family: 'root',
    growDays: 2, waterNeed: 1, seedCost: 3, sellPrice: 8,
    season: 'dewwake', color: PALETTE.radish, blurb: 'Quick and cheerful. Ready in 2 watered nights.',
  },
  tomato: {
    id: 'tomato', name: 'Lantern Tomato', family: 'vine',
    growDays: 4, waterNeed: 2, seedCost: 6, sellPrice: 18,
    season: 'suncrest', color: PALETTE.tomato, blurb: 'Glowing lanterns on the vine. Needs 2 water a night.',
  },
  pumpkin: {
    id: 'pumpkin', name: 'Copper Pumpkin', family: 'vine',
    growDays: 6, waterNeed: 2, seedCost: 10, sellPrice: 32,
    season: 'suncrest', color: PALETTE.pumpkin, blurb: 'Slow, heavy, and worth the wait.',
  },
  sunflower: {
    id: 'sunflower', name: 'Halo Sunflower', family: 'glow',
    growDays: 4, waterNeed: 1, seedCost: 5, sellPrice: 15,
    season: 'lanternfall', color: PALETTE.sunflower, blurb: 'Turns its gold face to the lanterns.',
  },
  moonberry: {
    id: 'moonberry', name: 'Velvet Moonberry', family: 'glow',
    growDays: 5, waterNeed: 2, seedCost: 8, sellPrice: 26,
    season: 'lanternfall', color: PALETTE.moonberry, blurb: 'Lavender berries that ripen after dark.',
  },
};

export const CROP_ORDER = ['radish', 'tomato', 'pumpkin', 'sunflower', 'moonberry'];

export const FAMILY_NAMES = { root: 'Root', vine: 'Vine', glow: 'Glow' };

export const TOOLS = [
  { id: 'hoe', name: 'Hoe', key: '1', hint: 'Hoe: click untouched grass to prepare a bed.' },
  { id: 'seeds', name: 'Seeds', key: '2', hint: 'Seeds: click an empty prepared bed to plant the selected seed.' },
  { id: 'can', name: 'Watering Can', key: '3', hint: 'Can: click a bed to water it (+2 moisture). Wet soil carries over nights.' },
  { id: 'basket', name: 'Basket', key: '4', hint: 'Basket: click a ready crop to harvest it.' },
];

export const TOOL_ORDER = ['hoe', 'seeds', 'can', 'basket'];

export const RULES = {
  cols: 6,
  rows: 5,
  daysPerSeason: 7,
  seasonCount: 3,
  totalDays: 21,
  startCoins: 40,
  startSeeds: { radish: 6, tomato: 3, pumpkin: 1, sunflower: 3, moonberry: 2 },
  moistureMax: 4,
  canWater: 2,
  seasonGrowthBonus: 1,
  seasonValueMultiplier: 1.25,
  ribbonBonus: 50,
};
