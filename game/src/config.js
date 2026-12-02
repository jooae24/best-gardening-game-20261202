// SUNGARDEN tuning: every number the game balances on lives here, so a balance
// pass edits one file and nothing else. Crops, pests, tools and the season
// calendar are plain data the simulation files read, never hard-coded there.
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const COLS = 10;
export const ROWS = 5;
export const PLOT_COUNT = COLS * ROWS;
export const DAYS_PER_SEASON = 7;
export const SEASON_COUNT = 4;
export const TOTAL_DAYS = DAYS_PER_SEASON * SEASON_COUNT;
export const DAY_LENGTH_S = 24;
export const COIN_GOAL = 7500;
export const START_COINS = 40;
export const START_WATER = 30;
export const MAX_HEARTS = 3;
export const SCORE_PER_HARVEST = 25;
export const SCORE_PER_SEASON_GOAL = 100;
export const SCORE_PER_STORM_SURVIVED = 150;

export const SEASONS = [
  { id: 'spring', name: 'SPRING', color: '#7ec850', sky: '#bfe8a8', soil: '#8a5a33' },
  { id: 'summer', name: 'SUMMER', color: '#f2b705', sky: '#ffe9a3', soil: '#7a4a28' },
  { id: 'autumn', name: 'AUTUMN', color: '#e07b39', sky: '#f6c89f', soil: '#6e3f22' },
  { id: 'winter', name: 'WINTER', color: '#7fb7d9', sky: '#d7ecf7', soil: '#5d4632' },
];

// id, name, season it loves, days to ripen in season, seed cost, sell price, leaf colour.
export const CROPS = [
  { id: 'lettuce', name: 'Lettuce', season: 0, days: 2, cost: 6, sell: 22, leaf: '#8fd14f' },
  { id: 'pea', name: 'Pea', season: 0, days: 3, cost: 8, sell: 34, leaf: '#5da83c' },
  { id: 'carrot', name: 'Carrot', season: 0, days: 3, cost: 7, sell: 30, leaf: '#e8862e' },
  { id: 'tomato', name: 'Tomato', season: 1, days: 2, cost: 10, sell: 48, leaf: '#e23b3b' },
  { id: 'corn', name: 'Corn', season: 1, days: 3, cost: 12, sell: 60, leaf: '#f2c531' },
  { id: 'sunflower', name: 'Sunflower', season: 1, days: 2, cost: 9, sell: 42, leaf: '#f2a007' },
  { id: 'pumpkin', name: 'Pumpkin', season: 2, days: 4, cost: 14, sell: 85, leaf: '#e07b12' },
  { id: 'potato', name: 'Potato', season: 2, days: 3, cost: 8, sell: 36, leaf: '#c9a86a' },
  { id: 'cabbage', name: 'Cabbage', season: 2, days: 3, cost: 9, sell: 40, leaf: '#7fb069' },
  { id: 'kale', name: 'Kale', season: 3, days: 2, cost: 6, sell: 26, leaf: '#3f7d44' },
  { id: 'garlic', name: 'Garlic', season: 3, days: 3, cost: 8, sell: 38, leaf: '#e8e0c8' },
  { id: 'leek', name: 'Leek', season: 3, days: 3, cost: 7, sell: 32, leaf: '#a8c686' },
];

// Growth stages every crop passes through, drawn differently each time.
export const GROWTH_STAGES = ['SEED', 'SPROUT', 'LEAFY', 'BUDDING', 'RIPE'];
export const STAGE_COUNT = GROWTH_STAGES.length;

// Six pests, each with its own appetite and season. hp = sprays needed to shoo.
export const PESTS = [
  { id: 'aphid', name: 'Aphid', icon: '●', color: '#7ac74f', hp: 1, speed: 22, seasons: [0, 1], eats: 'sprout', note: 'slows growth' },
  { id: 'snail', name: 'Snail', icon: '◎', color: '#b08968', hp: 1, speed: 12, seasons: [0, 2], eats: 'sprout', note: 'eats sprouts' },
  { id: 'locust', name: 'Locust', icon: '✦', color: '#d9a404', hp: 2, speed: 46, seasons: [1, 2], eats: 'ripe', note: 'devours ripe crops' },
  { id: 'crow', name: 'Crow', icon: '▲', color: '#3a3a4a', hp: 2, speed: 60, seasons: [1, 3], eats: 'ripe', note: 'steals harvest' },
  { id: 'mole', name: 'Mole', icon: '◆', color: '#6b4f2a', hp: 2, speed: 30, seasons: [2, 3], eats: 'any', note: 'uproots beds' },
  { id: 'blight', name: 'Blight', icon: '✚', color: '#8e44ad', hp: 3, speed: 8, seasons: [0, 1, 2, 3], eats: 'any', note: 'spreads to neighbours' },
];

// Eight tools/upgrades in the shop. canTier 0/1/2 raise water capacity and splash.
export const TOOLS = [
  { id: 'can1', name: 'Copper Can', cost: 0, owned: true, kind: 'can', tier: 1, capacity: 30, desc: 'Water 1 bed per pour' },
  { id: 'can2', name: 'Iron Can', cost: 120, owned: false, kind: 'can', tier: 2, capacity: 45, desc: 'Water 3 beds per pour' },
  { id: 'can3', name: 'Golden Can', cost: 320, owned: false, kind: 'can', tier: 3, capacity: 60, desc: 'Water 5 beds per pour' },
  { id: 'hoe', name: 'Sturdy Hoe', cost: 60, owned: false, kind: 'hoe', desc: 'Clear a withered bed free' },
  { id: 'fertilizer', name: 'Fertilizer Bag', cost: 90, owned: false, kind: 'fertilizer', desc: 'Feed a bed: grows 1 day faster' },
  { id: 'scarecrow', name: 'Scarecrow', cost: 150, owned: false, kind: 'scarecrow', desc: 'Crows stay away for good' },
  { id: 'sprinkler', name: 'Sprinkler', cost: 220, owned: false, kind: 'sprinkler', desc: 'Waters 4 beds every dawn' },
  { id: 'greenhouse', name: 'Greenhouse', cost: 400, owned: false, kind: 'greenhouse', desc: 'Any crop grows in any season' },
];

// One harvest quota per season: hit it before the season ends for a coin bonus.
export const SEASON_GOALS = [
  { season: 0, label: 'Harvest 10 spring crops', need: 10, bonus: 120 },
  { season: 1, label: 'Harvest 14 summer crops', need: 14, bonus: 180 },
  { season: 2, label: 'Harvest 14 autumn crops', need: 14, bonus: 220 },
  { season: 3, label: 'Harvest 12 winter crops', need: 12, bonus: 260 },
];

// The season storm: a three-phase boss event on day 7 of every season.
export const STORMS = [
  { season: 0, name: 'SPRING RAINSTORM', phases: ['Drizzle', 'Downpour', 'Flood'] },
  { season: 1, name: 'SUMMER HEATWAVE', phases: ['Dry Wind', 'Scorch', 'Wildfire'] },
  { season: 2, name: 'AUTUMN LOCUST SWARM', phases: ['Scouts', 'Swarm', 'Cloud'] },
  { season: 3, name: 'WINTER FROSTFALL', phases: ['Flurry', 'Blizzard', 'Deep Freeze'] },
];

export const BEST_KEY = 'sungarden-best-score-v1';
export const STEP = 1 / 60;
