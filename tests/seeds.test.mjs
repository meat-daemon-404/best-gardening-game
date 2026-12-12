import test from 'node:test';
import assert from 'node:assert/strict';
import { CROP_ORDER, CROPS, POUCH, STEP, GRID_X, GRID_Y, PLOT } from '../game/src/config.js';
import { createWorld, step, EV_BOUGHT, EV_SOWN, EV_TILLED } from '../game/src/world.js';
import { SHOP, shopRowAt } from '../game/src/render.js';

const click = { x: GRID_X + PLOT / 2, y: GRID_Y + PLOT / 2 };
const slots = ['carrot', 'tomato', 'pumpkin', 'kale', 'lettuce', 'sunflower', 'corn', 'strawberry'];

for (const [slot, seed] of slots.entries()) {
  test(`key ${slot + 1}: buy and sow ${seed}`, () => {
    const world = createWorld(1);
    const before = world.seeds[seed];
    const money = world.coins;
    const y = SHOP.rowY + (CROP_ORDER.indexOf(seed) + 0.5) * SHOP.rowH;
    const row = shopRowAt(SHOP.x + SHOP.w / 2, y);
    step(world, STEP, { toggleShop: true });
    assert.ok(step(world, STEP, { buy: CROP_ORDER[row] }) & EV_BOUGHT);
    assert.equal(world.coins, money - CROPS[seed].seed);
    assert.equal(world.seeds[seed], before + 1);
    step(world, STEP, { toggleShop: true, select: slot });
    assert.ok(step(world, STEP, { click }) & EV_TILLED);
    assert.ok(step(world, STEP, { click }) & EV_SOWN);
    assert.equal(world.plots[0].crop, seed);
    assert.equal(world.seeds[seed], before);
  });
}

test('Q reaches every shop seed once, then wraps to carrot', () => {
  const world = createWorld(1);
  const cycle = [];
  for (let i = 0; i < CROP_ORDER.length; i++) {
    cycle.push(POUCH[world.selected]);
    step(world, STEP, { cycleSeed: true });
  }
  assert.deepEqual(cycle, slots);
  assert.deepEqual([...cycle].sort(), [...CROP_ORDER].sort());
  assert.equal(world.selected, 0);
});

test('all shop rows fit the panel; the bottom edge is not a seed', () => {
  const bottom = SHOP.rowY + CROP_ORDER.length * SHOP.rowH;
  assert.ok(bottom <= SHOP.y + SHOP.h);
  assert.equal(shopRowAt(SHOP.x + 100, bottom), -1);
});
