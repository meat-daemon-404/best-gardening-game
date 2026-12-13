// Bloomstead — boot and the one loop. Reads input every frame, advances the
// world in fixed 1/60 s steps, paints. Four screens: title, play, paused,
// season report. Handles `?shot=` staging vs normal play, pauses when the
// tab hides, and keeps the best score in localStorage.

import { FIELD_H, FIELD_W, STEP, SEASON_NAMES } from './config.js';
import {
  EV_BOUGHT, EV_HARVESTED, EV_LEVEL, EV_PEST, EV_REFILL, EV_SEASON,
  EV_SOLD, EV_SOWN, EV_TILLED, EV_WATERED, EV_WILTED,
  createWorld, scoreOf, step,
} from './world.js';
import { createInput } from './input.js';
import { render, shopRowAt } from './render.js';
import { sfx } from './audio.js';
import { stageShot } from './shots.js';
import { CROP_ORDER } from './config.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || '1') || 1;

let world;
let screen;

if (shotName) {
  // Deterministic screenshot mode: stage the scene, paint twice, signal.
  const staged = stageShot(shotName, seed);
  world = staged.world;
  screen = staged.screen;
  render(ctx, world, screen);
  render(ctx, world, screen);
  window.__shotReady = true;
} else {
  world = createWorld(seed);
  screen = 'title';
  let last = performance.now();
  let acc = 0;
  let statusTimer = 0;

  const input = createInput(canvas);

  function announce(text) {
    if (statusEl) statusEl.textContent = text;
  }

  function playEvents(ev) {
    if (ev & EV_TILLED) sfx.till();
    if (ev & EV_SOWN) sfx.sow();
    if (ev & EV_WATERED) sfx.water();
    if (ev & EV_HARVESTED) { sfx.harvest(); sfx.coin(); }
    if (ev & EV_SOLD) sfx.coin();
    if (ev & EV_PEST) sfx.pest();
    if (ev & EV_SEASON) sfx.season();
    if (ev & EV_LEVEL) sfx.level();
    if (ev & EV_WILTED) sfx.wilt();
    if (ev & EV_BOUGHT) sfx.buy();
    if (ev & EV_REFILL) sfx.refill();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    const inp = input.read({ deferActions: screen === 'play' && acc + dt < STEP });

    if (inp.mute) {
      const muted = sfx.toggleMute();
      announce(muted ? 'Sound muted.' : 'Sound on.');
    }
    if (inp.restart && screen !== 'title') {
      world = createWorld(world.seed + 1);
      screen = 'play';
      announce('A fresh garden. Spring, day 1.');
    }
    if (inp.pause && screen === 'play') {
      screen = 'paused';
      announce('Paused.');
    } else if (inp.pause && screen === 'paused') {
      screen = 'play';
      announce('Resumed.');
    }

    if (screen === 'title') {
      if (inp.confirm || inp.click) {
        sfx.unlock();
        world.started = true;
        screen = 'play';
        announce('Welcome to Bloomstead. Till a plot to begin.');
      }
    } else if (screen === 'report') {
      if (inp.confirm || inp.click) {
        world.report = null;
        screen = 'play';
      }
    } else if (screen === 'play') {
      // A click inside the open shop buys that row's seed.
      if (inp.click && world.shopOpen) {
        const row = shopRowAt(inp.click.x, inp.click.y);
        if (row >= 0) {
          inp.buy = CROP_ORDER[row];
          inp.click = null;
        }
      }
      acc += dt;
      let ev = 0;
      let guard = 0;
      while (acc >= STEP && guard < 8) {
        ev |= step(world, STEP, inp, false);
        inp.click = null;
        inp.water = false;
        inp.sell = false;
        inp.toggleShop = false;
        inp.cycleSeed = false;
        inp.select = null;
        inp.buy = null;
        acc -= STEP;
        guard++;
      }
      playEvents(ev);
      if (ev & EV_SEASON && world.report) {
        screen = 'report';
        const r = world.report;
        announce(`${r.next} has arrived. ${r.season}: ${r.harvests} harvests, ${r.earned} coins earned.`);
      } else if (world.messageT > 0 && world.message) {
        statusTimer -= dt;
        if (statusTimer <= 0) {
          announce(world.message);
          statusTimer = 2;
        }
      }
      // Best score, kept across visits.
      try {
        const best = Number(localStorage.getItem('bloomstead-best') || '0');
        const score = scoreOf(world);
        if (score > best) localStorage.setItem('bloomstead-best', String(score));
      } catch (e) {
        // Private mode may block storage; the game plays on regardless.
      }
    }

    render(ctx, world, screen);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === 'play') screen = 'paused';
  });

  canvas.addEventListener('mousedown', () => sfx.unlock());
  window.addEventListener('keydown', () => sfx.unlock(), { once: true });

  announce('Bloomstead. Press Space or click to start your garden.');
  requestAnimationFrame(frame);
}

// Keep the canvas at the field's aspect ratio whatever the window is.
function fitCanvas() {
  const scale = Math.min(window.innerWidth / FIELD_W, window.innerHeight / FIELD_H);
  canvas.style.width = `${Math.floor(FIELD_W * scale)}px`;
  canvas.style.height = `${Math.floor(FIELD_H * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();
