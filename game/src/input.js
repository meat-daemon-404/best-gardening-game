// Bloomstead — keyboard + mouse, turned into one plain input object per frame.
// The world consumes the edges (click, water, sell, ...) exactly once.

import { FIELD_W, FIELD_H, POUCH } from './config.js';

export function createInput(canvas) {
  const held = new Set();
  const edges = {};
  let mouseX = FIELD_W / 2;
  let mouseY = FIELD_H / 2;
  let click = null;
  let blur = false;

  function toField(clientX, clientY) {
    const r = canvas.getBoundingClientRect();
    const sx = FIELD_W / r.width;
    const sy = FIELD_H / r.height;
    return { x: (clientX - r.left) * sx, y: (clientY - r.top) * sy };
  }

  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (!e.repeat) edges[e.code] = true;
    held.add(e.code);
  });
  window.addEventListener('keyup', (e) => held.delete(e.code));
  window.addEventListener('blur', () => { held.clear(); blur = true; });
  canvas.addEventListener('mousemove', (e) => {
    const p = toField(e.clientX, e.clientY);
    mouseX = p.x;
    mouseY = p.y;
  });
  canvas.addEventListener('mousedown', (e) => {
    const p = toField(e.clientX, e.clientY);
    mouseX = p.x;
    mouseY = p.y;
    click = { x: p.x, y: p.y, button: e.button };
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  // Read the frame's input and clear the edges. Returns a fresh object the
  // world can consume; the caller may add shop-buy info before stepping.
  function read() {
    const input = {
      mx: 0, my: 0, fast: false,
      click: null, mouseX, mouseY,
      water: false, sell: false, toggleShop: false, cycleSeed: false,
      select: null, pause: false, mute: false, restart: false,
      confirm: false, buy: null, blurred: blur,
    };
    blur = false;
    if (held.has('up') || held.has('KeyW') || held.has('ArrowUp')) input.my -= 1;
    if (held.has('down') || held.has('KeyS') || held.has('ArrowDown')) input.my += 1;
    if (held.has('left') || held.has('KeyA') || held.has('ArrowLeft')) input.mx -= 1;
    if (held.has('right') || held.has('KeyD') || held.has('ArrowRight')) input.mx += 1;
    input.fast = held.has('ShiftLeft') || held.has('ShiftRight');
    if (click) { input.click = click; click = null; }
    if (edges.KeyE) input.water = true;
    if (edges.KeyH) input.sell = true;
    if (edges.KeyB) input.toggleShop = true;
    if (edges.KeyQ) input.cycleSeed = true;
    if (edges.KeyP || edges.Escape) input.pause = true;
    if (edges.KeyM) input.mute = true;
    if (edges.KeyR) input.restart = true;
    if (edges.Space || edges.Enter) input.confirm = true;
    for (let i = 0; i < POUCH.length; i++) {
      if (edges['Digit' + (i + 1)]) input.select = i;
    }
    for (const k of Object.keys(edges)) delete edges[k];
    return input;
  }

  return { read, get mouse() { return { x: mouseX, y: mouseY }; } };
}
