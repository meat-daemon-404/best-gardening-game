// Bloomstead — every tuning number and colour lives here.
// The logical field is 1280x720; the renderer scales it to the window.
// The simulation runs at a fixed step of 1/60 s.

export const FIELD_W = 1280;
export const FIELD_H = 720;
export const STEP = 1 / 60;
export const HUD_H = 64;

// --- the garden beds -------------------------------------------------------
export const PLOT_COLS = 8;
export const PLOT_ROWS = 5;
export const PLOT = 86; // plot square size, px
export const PLOT_GAP = 8;
export const GRID_X = 44;
export const GRID_Y = 92;

// --- the gardener ----------------------------------------------------------
export const GARDENER_SPEED = 250; // px/s
export const GARDENER_FAST = 1.6; // Shift multiplier
export const GARDENER_R = 15;

// --- the watering can ------------------------------------------------------
export const CAN_MAX = 10; // units of water the can holds
export const WATER_PER_USE = 1; // units spent per watering
export const WATER_MOISTURE = 45; // moisture added to a plot
export const MOISTURE_MAX = 100;
export const MOISTURE_DRY_BELOW = 20; // a crop stalls under this
export const MOISTURE_DRAIN_SUMMER = 2.0; // per second
export const MOISTURE_DRAIN_OTHER = 1.0; // per second
export const RAIN_MOISTURE_RATE = 3.0; // per second while it rains
export const WILT_AFTER_DRY_S = 15; // seconds at moisture 0 before wilting

// --- time ------------------------------------------------------------------
export const DAY_LENGTH_S = 20; // one in-game day, seconds
export const DAYS_PER_SEASON = 7;
export const SEASON_NAMES = ['Spring', 'Summer', 'Autumn', 'Winter'];
export const SEASON_ICONS = ['\u273F', '\u2600', '\u2766', '\u2744']; // flower, sun, leaf, snowflake

// --- crops -----------------------------------------------------------------
// matureS: seconds to grow from seed to ripe at factor 1.0.
// stages: number of visible growth stages (sprout counts as stage 0).
// season: index of the season the crop loves (grows 1.2x); 0.5x off-season.
// hardy: keeps growing in winter at normal speed.
export const CROPS = {
  carrot: { name: 'Carrot', seed: 2, sell: 6, matureS: 25, stages: 3, season: 0, hardy: false, color: '#ff7f2a', leaf: '#3f9e3f', seedCount: 4 },
  lettuce: { name: 'Lettuce', seed: 2, sell: 5, matureS: 20, stages: 3, season: 0, hardy: false, color: '#8fd14f', leaf: '#5da83a', seedCount: 2 },
  tomato: { name: 'Tomato', seed: 4, sell: 12, matureS: 35, stages: 4, season: 1, hardy: false, color: '#e33e2b', leaf: '#2f7d32', seedCount: 0 },
  sunflower: { name: 'Sunflower', seed: 3, sell: 10, matureS: 30, stages: 4, season: 1, hardy: false, color: '#ffc93c', leaf: '#4c8a2f', seedCount: 0 },
  pumpkin: { name: 'Pumpkin', seed: 6, sell: 22, matureS: 50, stages: 4, season: 2, hardy: false, color: '#ff8c1a', leaf: '#2e7d32', seedCount: 0 },
  corn: { name: 'Corn', seed: 5, sell: 15, matureS: 40, stages: 4, season: 2, hardy: false, color: '#ffd94d', leaf: '#3e8e41', seedCount: 0 },
  kale: { name: 'Kale', seed: 3, sell: 9, matureS: 30, stages: 3, season: 3, hardy: true, color: '#2e7d4f', leaf: '#1f5c38', seedCount: 0 },
  strawberry: { name: 'Strawberry', seed: 4, sell: 11, matureS: 28, stages: 3, season: 0, hardy: false, color: '#ef3b5e', leaf: '#3c9e4d', seedCount: 0 },
};
export const CROP_ORDER = ['carrot', 'lettuce', 'tomato', 'sunflower', 'pumpkin', 'corn', 'kale', 'strawberry'];
// Keep the original 1-4 shortcuts, then add the remaining shop seeds in order.
const FIRST_POUCH = ['carrot', 'tomato', 'pumpkin', 'kale'];
export const POUCH = [...FIRST_POUCH, ...CROP_ORDER.filter((key) => !FIRST_POUCH.includes(key))];

// --- pests -----------------------------------------------------------------
export const PEST_MIN_S = 18; // earliest next pest
export const PEST_MAX_S = 30; // latest next pest
export const PEST_MAX_ON_FIELD = 2;
export const PEST_STAGE_LOSS_S = 20; // unattended: crop loses one stage
export const PEST_EAT_S = 40; // unattended: crop is eaten

// --- economy ---------------------------------------------------------------
export const START_COINS = 20;
export const BASKET_MAX = 20;
export const HARVEST_SCORE = 10;
export const LEVEL_EVERY_HARVESTS = 10; // harvests per garden level
export const LEVEL_UP_SEED_BONUS = 2; // free seeds of a random kind per level

// --- places in the field ----------------------------------------------------
export const POND = { x: 1016, y: 96, w: 220, h: 128 };
export const STALL = { x: 1016, y: 420, w: 220, h: 176 };
export const COMPOST = { x: 1016, y: 252, w: 104, h: 84 };
export const SIGN = { x: 1136, y: 252, w: 100, h: 84 };

// --- seasonal palettes ------------------------------------------------------
export const SEASON_STYLE = [
  { sky: '#bfe6ff', grass: '#79c94f', grassDark: '#66b53e', soil: '#8a5a3b', soilDark: '#6f4529', path: '#d9c49a', label: 'Spring', tint: 'rgba(120,200,90,0.10)' },
  { sky: '#ffe9a8', grass: '#8cc63f', grassDark: '#79ad33', soil: '#9a6a42', soilDark: '#7c5230', path: '#e3cd9e', label: 'Summer', tint: 'rgba(255,210,90,0.12)' },
  { sky: '#ffd9a0', grass: '#c98f3d', grassDark: '#b57a2e', soil: '#7d5233', soilDark: '#63401f', path: '#d8b98a', label: 'Autumn', tint: 'rgba(255,150,60,0.12)' },
  { sky: '#d6e6f5', grass: '#dfe9f2', grassDark: '#c9d8e8', soil: '#6e5138', soilDark: '#543d28', path: '#cfc4ae', label: 'Winter', tint: 'rgba(180,210,240,0.18)' },
];

// --- HUD colours ------------------------------------------------------------
export const HUD_BG = '#2f3b2c';
export const HUD_TEXT = '#f5f0dc';
export const HUD_MUTED = '#c9c2a4';
export const PANEL_BG = 'rgba(38,48,36,0.92)';
export const PANEL_EDGE = '#5d7355';
export const GOLD = '#ffcf4d';
