import test from 'node:test';
import assert from 'node:assert/strict';
import { createInput } from '../game/src/input.js';

function fixture() {
  const keys = new EventTarget();
  const canvas = new EventTarget();
  canvas.getBoundingClientRect = () => ({ left: 10, top: 20, width: 640, height: 360 });
  const previous = globalThis.window;
  let input;
  try {
    globalThis.window = keys;
    input = createInput(canvas);
  } finally {
    if (previous === undefined) delete globalThis.window;
    else globalThis.window = previous;
  }
  return {
    read: input.read,
    tap(code) {
      for (const type of ['keydown', 'keyup']) keys.dispatchEvent(Object.assign(new Event(type), { code }));
    },
    click() {
      canvas.dispatchEvent(Object.assign(new Event('mousedown'), { clientX: 60, clientY: 80, button: 0 }));
    },
  };
}

const noStep = { deferActions: true };

test('render-only frames retain released keys and the scaled click for exactly one tick', () => {
  const { read, tap, click } = fixture();
  for (const key of ['KeyE', 'KeyH', 'KeyQ', 'KeyB', 'Digit8']) tap(key);
  click();
  const fields = ({ water, sell, cycleSeed, toggleShop, select, click }) =>
    [water, sell, cycleSeed, toggleShop, select, click];
  const empty = [false, false, false, false, null, null];
  assert.deepEqual(fields(read(noStep)), empty);
  tap('KeyM');
  assert.equal(read(noStep).mute, true);
  const next = read();
  assert.deepEqual(fields(next), [true, true, true, true, 7, { x: 100, y: 120, button: 0 }]);
  assert.equal(next.mute, false);
  assert.deepEqual(fields(read()), empty);
});

for (const key of ['KeyP', 'Escape', 'KeyR']) {
  test(key + ' takes effect immediately and cancels pending actions', () => {
    const { read, tap, click } = fixture();
    tap('KeyQ');
    click();
    read(noStep);
    tap(key);
    const control = read(noStep);
    assert.equal(key === 'KeyR' ? control.restart : control.pause, true);
    for (const frame of [control, read()]) {
      assert.equal(frame.click, null);
      assert.equal(frame.cycleSeed, false);
    }
  });
}
