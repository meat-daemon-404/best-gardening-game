// Bloomstead — rules and state only. No drawing, no browser APIs, no
// allocations in the hot loop beyond the small input objects the caller hands
// in. step(dt, input, harmless) advances one fixed step and returns event
// bit flags so the caller knows what sound or announcement to play.

import {
  BASKET_MAX, CAN_MAX, COMPOST, CROP_ORDER, CROPS, DAY_LENGTH_S,
  DAYS_PER_SEASON, FIELD_H, FIELD_W, GARDENER_FAST, GARDENER_R,
  GARDENER_SPEED, GRID_X, GRID_Y, HARVEST_SCORE, HUD_H, LEVEL_EVERY_HARVESTS,
  LEVEL_UP_SEED_BONUS, MOISTURE_DRAIN_OTHER, MOISTURE_DRAIN_SUMMER,
  MOISTURE_DRY_BELOW, MOISTURE_MAX, PEST_EAT_S, PEST_MAX_ON_FIELD,
  PEST_MAX_S, PEST_MIN_S, PEST_STAGE_LOSS_S, PLOT, PLOT_COLS, PLOT_GAP,
  PLOT_ROWS, POND, POUCH, RAIN_MOISTURE_RATE, SEASON_NAMES, STALL, START_COINS,
  WATER_MOISTURE, WATER_PER_USE, WILT_AFTER_DRY_S,
} from './config.js';
import { makeRng, pick, range } from './random.js';

// Event bit flags returned by step().
export const EV_TILLED = 1;
export const EV_SOWN = 2;
export const EV_WATERED = 4;
export const EV_HARVESTED = 8;
export const EV_SOLD = 16;
export const EV_PEST = 32;
export const EV_SEASON = 64;
export const EV_WILTED = 128;
export const EV_LEVEL = 256;
export const EV_BOUGHT = 512;
export const EV_REFILL = 1024;
export const EV_STARTED = 2048;

// Plot states.
export const BARE = 0;
export const TILLED = 1;
export const CROP = 2;
export const WILTED = 3;

const WEATHER_BY_SEASON = [
  ['clear', 'clear', 'rain', 'rain', 'clear'], // spring: light rain
  ['clear', 'clear', 'clear', 'rain', 'clear'], // summer: mostly sun
  ['clear', 'leaves', 'clear', 'leaves', 'rain'], // autumn: falling leaves
  ['snow', 'clear', 'snow', 'clear', 'snow'], // winter: snow
];

function plotAt(world, px, py) {
  const col = Math.floor((px - GRID_X) / (PLOT + PLOT_GAP));
  const row = Math.floor((py - GRID_Y) / (PLOT + PLOT_GAP));
  if (col < 0 || col >= PLOT_COLS || row < 0 || row >= PLOT_ROWS) return -1;
  const lx = px - (GRID_X + col * (PLOT + PLOT_GAP));
  const ly = py - (GRID_Y + row * (PLOT + PLOT_GAP));
  if (lx < 0 || lx >= PLOT || ly < 0 || ly >= PLOT) return -1;
  return row * PLOT_COLS + col;
}

function inRect(x, y, r) {
  return x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
}

function seasonFactor(crop, season) {
  if (season === 3 && !crop.hardy) return 0.15; // winter stops most crops
  if (crop.season === season) return 1.2; // in-season crops thrive
  return 0.5; // out of season: slow, never dead
}

function stageOf(crop, growth) {
  const s = Math.floor((growth / 100) * crop.stages);
  return s >= crop.stages ? crop.stages : s;
}

export function createWorld(seed) {
  const rng = makeRng(seed);
  const plots = [];
  for (let i = 0; i < PLOT_COLS * PLOT_ROWS; i++) {
    plots.push({ state: BARE, crop: null, growth: 0, moisture: 0, dryS: 0, pest: false, pestAge: 0, pestHit: false });
  }
  const seeds = {};
  for (const key of CROP_ORDER) seeds[key] = 0;
  seeds.carrot = CROPS.carrot.seedCount;
  seeds.lettuce = CROPS.lettuce.seedCount;

  const bees = [];
  for (let i = 0; i < 6; i++) {
    bees.push({ x: range(rng, 80, 1200), y: range(rng, 120, 640), ph: range(rng, 0, 6.28), sp: range(rng, 12, 30) });
  }

  return {
    rng, seed,
    time: 0, dayTime: 0, day: 0, season: 0, totalDays: 0,
    coins: START_COINS, earned: 0, harvests: 0, level: 1,
    seeds, basket: {}, basketCount: 0,
    can: CAN_MAX,
    plots,
    gardener: { x: FIELD_W / 2, y: 560, face: 1, watering: 0, moving: false },
    selected: 0, // index into POUCH
    weather: { kind: 'clear', t: 8 },
    pestTimer: range(rng, PEST_MIN_S, PEST_MAX_S),
    seasonStats: { harvests: 0, earned: 0, best: null, bestCount: 0 },
    report: null,
    shopOpen: false,
    bees,
    message: '', messageT: 0,
    started: false,
    rainT: 0, // visual rain streak timer, kept here so shots are deterministic
    leafT: 0,
  };
}

function setMessage(world, text, seconds) {
  world.message = text;
  world.messageT = seconds;
}

function sellBasket(world) {
  if (world.basketCount === 0) return 0;
  let total = 0;
  for (const key of CROP_ORDER) {
    const n = world.basket[key] || 0;
    if (n > 0) {
      total += n * CROPS[key].sell;
      world.basket[key] = 0;
    }
  }
  world.basketCount = 0;
  world.coins += total;
  world.earned += total;
  world.seasonStats.earned += total;
  return total;
}

function nearestPlot(world, maxDist) {
  const g = world.gardener;
  let best = -1;
  let bestD = maxDist;
  for (let i = 0; i < world.plots.length; i++) {
    const col = i % PLOT_COLS;
    const row = Math.floor(i / PLOT_COLS);
    const cx = GRID_X + col * (PLOT + PLOT_GAP) + PLOT / 2;
    const cy = GRID_Y + row * (PLOT + PLOT_GAP) + PLOT / 2;
    const d = Math.hypot(g.x - cx, g.y - cy);
    if (d < bestD) { bestD = d; best = i; }
  }
  return best;
}

function waterPlot(world, i) {
  const p = world.plots[i];
  if (p.state !== TILLED && p.state !== CROP) return false;
  if (world.can < WATER_PER_USE) return false;
  world.can -= WATER_PER_USE;
  p.moisture = Math.min(MOISTURE_MAX, p.moisture + WATER_MOISTURE);
  if (p.state === TILLED) p.moisture = Math.min(MOISTURE_MAX, p.moisture);
  world.gardener.watering = 0.45;
  return true;
}

function plotAction(world, i) {
  const p = world.plots[i];
  let ev = 0;
  if (p.pest) {
    p.pest = false;
    p.pestAge = 0;
    p.pestHit = false;
    setMessage(world, 'Pest shooed away! +1', 1.5);
    return EV_PEST;
  }
  if (p.state === WILTED) {
    p.state = BARE;
    p.crop = null;
    p.growth = 0;
    setMessage(world, 'Cleared the wilted plant.', 1.5);
    return EV_TILLED;
  }
  if (p.state === CROP && p.growth >= 100) {
    const key = p.crop;
    if (world.basketCount >= BASKET_MAX) {
      setMessage(world, 'Basket is full — sell at the stall (H).', 2);
      return 0;
    }
    world.basket[key] = (world.basket[key] || 0) + 1;
    world.basketCount += 1;
    world.harvests += 1;
    world.seasonStats.harvests += 1;
    if (world.seasonStats.bestCount < (world.basket[key] || 0)) {
      world.seasonStats.best = key;
      world.seasonStats.bestCount = world.basket[key];
    }
    const lvl = 1 + Math.floor(world.harvests / LEVEL_EVERY_HARVESTS);
    if (lvl > world.level) {
      world.level = lvl;
      const bonus = pick(world.rng, CROP_ORDER);
      world.seeds[bonus] += LEVEL_UP_SEED_BONUS;
      setMessage(world, `Garden level ${lvl}! +${LEVEL_UP_SEED_BONUS} ${CROPS[bonus].name} seeds.`, 3);
      ev |= EV_LEVEL;
    } else {
      setMessage(world, `Harvested a ${CROPS[key].name}!`, 1.5);
    }
    p.state = TILLED;
    p.crop = null;
    p.growth = 0;
    p.moisture = Math.max(p.moisture, 25);
    return ev | EV_HARVESTED;
  }
  if (p.state === CROP) {
    if (waterPlot(world, i)) return EV_WATERED;
    setMessage(world, 'The can is empty — refill at the pond.', 2);
    return 0;
  }
  if (p.state === TILLED) {
    // Sow the selected seed if we have one, else water.
    const key = POUCH[world.selected];
    if (world.seeds[key] > 0) {
      world.seeds[key] -= 1;
      p.state = CROP;
      p.crop = key;
      p.growth = 0;
      p.pest = false;
      setMessage(world, `Sowed ${CROPS[key].name}.`, 1.5);
      return EV_SOWN;
    }
    if (waterPlot(world, i)) return EV_WATERED;
    setMessage(world, `No ${CROPS[key].name} seeds — buy some at the stall (B).`, 2.5);
    return 0;
  }
  // Bare soil: till it.
  p.state = TILLED;
  p.moisture = 30;
  setMessage(world, 'Tilled the soil.', 1.2);
  return EV_TILLED;
}

export function step(world, dt, input, harmless) {
  let ev = 0;
  world.time += dt;
  if (world.messageT > 0) world.messageT -= dt;
  if (world.gardener.watering > 0) world.gardener.watering -= dt;

  // --- day / season clock -------------------------------------------------
  world.dayTime += dt;
  if (world.dayTime >= DAY_LENGTH_S) {
    world.dayTime -= DAY_LENGTH_S;
    world.day += 1;
    world.totalDays += 1;
    if (world.day >= DAYS_PER_SEASON) {
      world.day = 0;
      const done = SEASON_NAMES[world.season];
      world.season = (world.season + 1) % 4;
      const s = world.seasonStats;
      world.report = {
        season: done,
        next: SEASON_NAMES[world.season],
        harvests: s.harvests,
        earned: s.earned,
      };
      world.seasonStats = { harvests: 0, earned: 0, best: null, bestCount: 0 };
      setMessage(world, `${SEASON_NAMES[world.season]} has arrived!`, 3);
      ev |= EV_SEASON;
    }
  }

  // --- weather --------------------------------------------------------------
  world.weather.t -= dt;
  if (world.weather.t <= 0) {
    const table = WEATHER_BY_SEASON[world.season];
    world.weather.kind = pick(world.rng, table);
    world.weather.t = range(world.rng, 6, 11);
  }
  const raining = world.weather.kind === 'rain';
  if (raining) world.rainT += dt;
  if (world.weather.kind === 'leaves') world.leafT += dt;

  // --- gardener movement ----------------------------------------------------
  const g = world.gardener;
  let mx = input.mx || 0;
  let my = input.my || 0;
  const len = Math.hypot(mx, my);
  if (len > 1) { mx /= len; my /= len; }
  const speed = GARDENER_SPEED * (input.fast ? GARDENER_FAST : 1);
  g.moving = len > 0.1;
  if (g.moving) {
    g.x += mx * speed * dt;
    g.y += my * speed * dt;
    if (mx !== 0) g.face = mx > 0 ? 1 : -1;
  }
  g.x = Math.max(24, Math.min(FIELD_W - 24, g.x));
  g.y = Math.max(HUD_H + 20, Math.min(FIELD_H - 16, g.y));
  // Keep out of the pond and the stall (simple push-out).
  for (const r of [POND, STALL]) {
    if (inRect(g.x, g.y, r)) {
      const dxl = g.x - r.x;
      const dxr = r.x + r.w - g.x;
      const dyt = g.y - r.y;
      const dyb = r.y + r.h - g.y;
      const m = Math.min(dxl, dxr, dyt, dyb);
      if (m === dxl) g.x = r.x - 1;
      else if (m === dxr) g.x = r.x + r.w + 1;
      else if (m === dyt) g.y = r.y - 1;
      else g.y = r.y + r.h + 1;
    }
  }

  // --- seed selection -------------------------------------------------------
  if (typeof input.select === 'number') {
    world.selected = ((input.select % POUCH.length) + POUCH.length) % POUCH.length;
  }
  if (input.cycleSeed) world.selected = (world.selected + 1) % POUCH.length;

  // --- shop -----------------------------------------------------------------
  if (input.toggleShop) world.shopOpen = !world.shopOpen;
  if (input.buy) {
    const key = input.buy;
    const crop = CROPS[key];
    if (crop && world.shopOpen && world.coins >= crop.seed) {
      world.coins -= crop.seed;
      world.seeds[key] += 1;
      ev |= EV_BOUGHT;
      setMessage(world, `Bought 1 ${crop.name} seed.`, 1.5);
    } else if (crop && world.shopOpen) {
      setMessage(world, `Not enough coins for ${crop.name} seeds.`, 2);
    }
  }

  // --- clicks ---------------------------------------------------------------
  if (input.click) {
    const { x, y } = input.click;
    if (world.shopOpen) {
      // Clicking the shop panel is handled by the caller through input.buy;
      // a click outside the panel closes it.
      if (x < 380 || x > 900 || y < 130 || y > 600) world.shopOpen = false;
    } else if (inRect(x, y, POND)) {
      if (world.can < CAN_MAX) {
        world.can = CAN_MAX;
        ev |= EV_REFILL;
        setMessage(world, 'Can refilled at the pond.', 1.5);
      }
    } else if (inRect(x, y, STALL)) {
      const got = sellBasket(world);
      if (got > 0) {
        ev |= EV_SOLD;
        setMessage(world, `Sold the basket for ${got} coins!`, 2.5);
      } else {
        world.shopOpen = true;
      }
    } else if (inRect(x, y, COMPOST)) {
      setMessage(world, 'Compost bin — wilted plants go here.', 1.5);
    } else {
      const i = plotAt(world, x, y);
      if (i >= 0) ev |= plotAction(world, i);
    }
  }

  // --- E: water the nearest plot (or refill at the pond) --------------------
  if (input.water) {
    if (inRect(g.x, g.y, { x: POND.x - 30, y: POND.y - 30, w: POND.w + 60, h: POND.h + 60 })) {
      if (world.can < CAN_MAX) {
        world.can = CAN_MAX;
        ev |= EV_REFILL;
        setMessage(world, 'Can refilled at the pond.', 1.5);
      }
    } else {
      const i = nearestPlot(world, 110);
      if (i >= 0 && waterPlot(world, i)) ev |= EV_WATERED;
    }
  }

  // --- H: sell the basket ----------------------------------------------------
  if (input.sell) {
    const got = sellBasket(world);
    if (got > 0) {
      ev |= EV_SOLD;
      setMessage(world, `Sold the basket for ${got} coins!`, 2.5);
    } else {
      setMessage(world, 'Basket is empty.', 1.5);
    }
  }

  // --- moisture, growth, wilting -------------------------------------------
  const drain = world.season === 1 ? MOISTURE_DRAIN_SUMMER : MOISTURE_DRAIN_OTHER;
  for (let i = 0; i < world.plots.length; i++) {
    const p = world.plots[i];
    if (p.state === BARE) continue;
    if (raining) p.moisture = Math.min(MOISTURE_MAX, p.moisture + RAIN_MOISTURE_RATE * dt);
    p.moisture = Math.max(0, p.moisture - drain * dt);
    if (p.state === WILTED) continue;
    if (p.state !== CROP) continue;
    if (p.moisture <= 0) {
      p.dryS += dt;
      if (p.dryS >= WILT_AFTER_DRY_S) {
        p.state = WILTED;
        p.crop = null;
        p.growth = 0;
        p.pest = false;
        ev |= EV_WILTED;
        setMessage(world, 'A crop wilted from thirst!', 2.5);
      }
      continue;
    }
    p.dryS = 0;
    const crop = CROPS[p.crop];
    const waterF = p.moisture >= MOISTURE_DRY_BELOW ? 1 : 0;
    const pestF = p.pest ? 0.5 : 1;
    const rate = (100 / crop.matureS) * waterF * seasonFactor(crop, world.season) * pestF;
    p.growth = Math.min(100, p.growth + rate * dt);
  }

  // --- pests ------------------------------------------------------------------
  world.pestTimer -= dt;
  if (world.pestTimer <= 0) {
    world.pestTimer = range(world.rng, PEST_MIN_S, PEST_MAX_S);
    let onField = 0;
    for (const p of world.plots) if (p.pest) onField++;
    if (onField < PEST_MAX_ON_FIELD) {
      const growing = [];
      for (let i = 0; i < world.plots.length; i++) {
        if (world.plots[i].state === CROP && world.plots[i].growth < 100) growing.push(i);
      }
      if (growing.length > 0) {
        const i = growing[Math.floor(world.rng() * growing.length)];
        world.plots[i].pest = true;
        world.plots[i].pestAge = 0;
        world.plots[i].pestHit = false;
      }
    }
  }
  for (let i = 0; i < world.plots.length; i++) {
    const p = world.plots[i];
    if (!p.pest) continue;
    p.pestAge += dt;
    if (!p.pestHit && p.pestAge >= PEST_STAGE_LOSS_S) {
      p.pestHit = true;
      const crop = CROPS[p.crop];
      p.growth = Math.max(0, p.growth - 100 / crop.stages);
      setMessage(world, 'A pest munched a crop!', 2);
    }
    if (p.pestAge >= PEST_EAT_S) {
      p.pest = false;
      p.pestAge = 0;
      p.state = BARE;
      p.crop = null;
      p.growth = 0;
      setMessage(world, 'A pest ate a whole crop!', 2.5);
    }
  }

  // --- bees drift (cosmetic, deterministic) ----------------------------------
  for (const b of world.bees) {
    b.x += Math.cos(b.ph + world.time * 0.7) * b.sp * dt;
    b.y += Math.sin(b.ph * 2 + world.time * 0.9) * b.sp * 0.6 * dt;
    if (b.x < 60) b.x = 1220;
    if (b.x > 1220) b.x = 60;
    if (b.y < 100) b.y = 640;
    if (b.y > 640) b.y = 100;
  }

  if (harmless) return ev; // staging mode: rules advance, no side effects needed
  return ev;
}

// Score: lifetime coins earned plus harvests.
export function scoreOf(world) {
  return world.earned + world.harvests * HARVEST_SCORE;
}

export { stageOf, seasonFactor, plotAt, inRect };
