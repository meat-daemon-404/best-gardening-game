// Bloomstead — the four deterministic screenshot scenes.
// Each scene builds a fresh garden from a fixed seed and stages it with the
// real rules' own state (plots, moisture, pests, basket, calendar), so the
// frame is exactly what real play renders. Same seed, same frame.
// The `?shot=` parameter picks the scene; painting twice then setting
// window.__shotReady = true signals the screenshot tool.

import { CROPS, GRID_X, GRID_Y, PLOT, PLOT_COLS, PLOT_GAP } from './config.js';
import { createWorld } from './world.js';

export const SHOT_NAMES = ['spring', 'water', 'summer', 'autumn'];

function setPlot(world, col, row, crop, growth, moisture) {
  const i = row * PLOT_COLS + col;
  const p = world.plots[i];
  p.state = 2; // CROP
  p.crop = crop;
  p.growth = growth;
  p.moisture = moisture;
  p.dryS = 0;
  p.pest = false;
  return p;
}

function tillRow(world, row, moisture) {
  for (let c = 0; c < PLOT_COLS; c++) {
    const p = world.plots[row * PLOT_COLS + c];
    p.state = 1; // TILLED
    p.moisture = moisture;
  }
}

function placeGardener(world, col, row) {
  world.gardener.x = GRID_X + col * (PLOT + PLOT_GAP) + PLOT / 2;
  world.gardener.y = GRID_Y + row * (PLOT + PLOT_GAP) + PLOT + 24;
  world.gardener.face = 1;
}

// Spring, day 1: the cover. Beds with crops at every stage, gardener with
// the can beside them, HUD and the Spring Day 1/7 calendar all visible.
function springScene(seed) {
  const world = createWorld(seed);
  world.started = true;
  tillRow(world, 3, 40);
  tillRow(world, 4, 35);
  setPlot(world, 0, 0, 'carrot', 100, 80); // mature, glowing
  setPlot(world, 1, 0, 'carrot', 55, 70);
  setPlot(world, 2, 0, 'carrot', 18, 60);
  setPlot(world, 3, 0, 'lettuce', 80, 75);
  setPlot(world, 4, 0, 'lettuce', 35, 65);
  setPlot(world, 5, 0, 'tomato', 60, 70);
  setPlot(world, 6, 0, 'sunflower', 90, 80);
  setPlot(world, 7, 0, 'sunflower', 45, 60);
  setPlot(world, 0, 1, 'strawberry', 70, 70);
  setPlot(world, 1, 1, 'strawberry', 25, 55);
  setPlot(world, 2, 1, 'carrot', 100, 85);
  setPlot(world, 3, 1, 'lettuce', 55, 60);
  setPlot(world, 4, 1, 'tomato', 30, 55);
  placeGardener(world, 2, 2);
  world.weather = { kind: 'clear', t: 9 };
  return { world, screen: 'play' };
}

// Mid-watering: the can tilted, droplets falling, one crop mature and
// glowing, moisture bars on the plots, carrots already in the basket.
function waterScene(seed) {
  const world = createWorld(seed);
  world.started = true;
  world.time = 30;
  world.dayTime = 10;
  world.day = 1;
  tillRow(world, 3, 50);
  setPlot(world, 0, 0, 'carrot', 100, 55);
  setPlot(world, 1, 0, 'carrot', 70, 90);
  setPlot(world, 2, 0, 'carrot', 45, 85);
  setPlot(world, 3, 0, 'carrot', 20, 80);
  setPlot(world, 4, 0, 'lettuce', 85, 75);
  setPlot(world, 5, 0, 'lettuce', 50, 70);
  setPlot(world, 6, 0, 'tomato', 65, 65);
  setPlot(world, 7, 0, 'tomato', 30, 60);
  setPlot(world, 1, 1, 'carrot', 60, 88);
  setPlot(world, 2, 1, 'carrot', 90, 82);
  world.basket = { carrot: 2 };
  world.basketCount = 2;
  world.coins = 24;
  world.earned = 4;
  world.harvests = 2;
  world.can = 8;
  placeGardener(world, 1, 1);
  world.gardener.watering = 0.45;
  world.weather = { kind: 'clear', t: 8 };
  return { world, screen: 'play' };
}

// Summer: tall sunflowers, budding tomatoes, a pest on one crop with the
// gardener closing in, coins grown, calendar on Summer.
function summerScene(seed) {
  const world = createWorld(seed);
  world.started = true;
  world.season = 1;
  world.day = 2;
  world.dayTime = 12;
  world.time = 120;
  setPlot(world, 0, 0, 'sunflower', 100, 60);
  setPlot(world, 1, 0, 'sunflower', 85, 70);
  setPlot(world, 2, 0, 'sunflower', 55, 65);
  setPlot(world, 3, 0, 'tomato', 62, 75);
  setPlot(world, 4, 0, 'tomato', 40, 70);
  setPlot(world, 5, 0, 'tomato', 88, 80);
  setPlot(world, 6, 0, 'sunflower', 70, 60);
  setPlot(world, 7, 0, 'corn', 50, 55);
  setPlot(world, 0, 1, 'tomato', 100, 70);
  setPlot(world, 1, 1, 'sunflower', 75, 65);
  setPlot(world, 2, 1, 'strawberry', 60, 60);
  const pestPlot = world.plots[1 * PLOT_COLS + 3];
  pestPlot.state = 2;
  pestPlot.crop = 'tomato';
  pestPlot.growth = 58;
  pestPlot.moisture = 66;
  pestPlot.pest = true;
  pestPlot.pestAge = 6;
  world.coins = 47;
  world.earned = 41;
  world.harvests = 6;
  world.basket = { tomato: 1, carrot: 2 };
  world.basketCount = 3;
  placeGardener(world, 3, 2);
  world.weather = { kind: 'clear', t: 9 };
  return { world, screen: 'play' };
}

// Autumn evening, day 6: mature pumpkins in the foreground, falling
// leaves, the seed stall and a full basket — harvest time.
function autumnScene(seed) {
  const world = createWorld(seed);
  world.started = true;
  world.season = 2;
  world.day = 5;
  world.dayTime = 16;
  world.time = 260;
  setPlot(world, 0, 0, 'pumpkin', 100, 55);
  setPlot(world, 1, 0, 'pumpkin', 100, 60);
  setPlot(world, 2, 0, 'pumpkin', 80, 58);
  setPlot(world, 3, 0, 'corn', 90, 62);
  setPlot(world, 4, 0, 'corn', 100, 65);
  setPlot(world, 5, 0, 'pumpkin', 65, 50);
  setPlot(world, 6, 0, 'tomato', 70, 55);
  setPlot(world, 7, 0, 'kale', 60, 60);
  setPlot(world, 0, 1, 'pumpkin', 100, 70);
  setPlot(world, 1, 1, 'corn', 75, 60);
  setPlot(world, 2, 1, 'carrot', 85, 55);
  tillRow(world, 3, 30);
  world.basket = { pumpkin: 4, corn: 3, tomato: 2, carrot: 3, kale: 2 };
  world.basketCount = 14;
  world.coins = 86;
  world.earned = 104;
  world.harvests = 14;
  world.level = 2;
  world.can = 6;
  placeGardener(world, 1, 2);
  world.weather = { kind: 'leaves', t: 10 };
  world.leafT = 4;
  return { world, screen: 'play' };
}

export function stageShot(name, seed) {
  const s = seed || 1;
  if (name === 'water') return waterScene(s);
  if (name === 'summer') return summerScene(s);
  if (name === 'autumn') return autumnScene(s);
  return springScene(s);
}

// Keep the crop table referenced so the outline shows the game's full range.
export const SHOT_CROPS = Object.keys(CROPS);
