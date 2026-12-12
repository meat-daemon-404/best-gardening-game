// Bloomstead — drawing only. Every pixel comes from the world state; this
// file never changes the rules. One cohesive flat-colour palette, seasonal
// tints, and a HUD that always shows coins, seeds, basket, can and calendar.

import {
  BARE, CROP, TILLED, WILTED, scoreOf,
} from './world.js';
import {
  COMPOST, CROP_ORDER, CROPS, DAYS_PER_SEASON, FIELD_H, FIELD_W, GOLD,
  GRID_X, GRID_Y, HUD_BG, HUD_H, HUD_MUTED, HUD_TEXT, PANEL_BG, PANEL_EDGE,
  PLOT, PLOT_COLS, PLOT_GAP, PLOT_ROWS, POND, POUCH, SEASON_ICONS,
  SEASON_NAMES, SEASON_STYLE, SIGN, STALL,
} from './config.js';

// The seed shop panel (world.js closes it on a click outside this rect).
export const SHOP = { x: 380, y: 130, w: 520, h: 470, rowY: 205, rowH: 48 };

// Which crop row a click inside the shop panel hits, or -1.
export function shopRowAt(x, y) {
  if (x < SHOP.x || x > SHOP.x + SHOP.w || y < SHOP.rowY || y >= SHOP.rowY + CROP_ORDER.length * SHOP.rowH) return -1;
  return Math.floor((y - SHOP.rowY) / SHOP.rowH);
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function plotXY(i) {
  const col = i % PLOT_COLS;
  const row = Math.floor(i / PLOT_COLS);
  return { x: GRID_X + col * (PLOT + PLOT_GAP), y: GRID_Y + row * (PLOT + PLOT_GAP) };
}

// Deterministic scatter: a pure function of index and whole seconds, so a
// staged screenshot paints the same weather every time.
function scatter(n, t, salt) {
  const v = Math.sin((n + 1) * 127.1 + salt * 311.7 + Math.floor(t * 2) * 0.13) * 43758.5453;
  return v - Math.floor(v);
}

function drawCrop(ctx, key, stage, cx, cy, mature) {
  const crop = CROPS[key];
  const s = PLOT;
  if (mature) {
    ctx.save();
    ctx.shadowColor = GOLD;
    ctx.shadowBlur = 18;
    ctx.fillStyle = 'rgba(255,207,77,0.25)';
    ctx.beginPath();
    ctx.arc(cx, cy, s * 0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.save();
  ctx.translate(cx, cy);
  if (key === 'sunflower' || key === 'corn') {
    // Tall crops rise above the plot.
    const h = stage === 0 ? 10 : stage === 1 ? 22 : stage === 2 ? 34 : 46;
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(0, 18);
    ctx.lineTo(0, 18 - h);
    ctx.stroke();
    ctx.fillStyle = crop.leaf;
    ctx.beginPath();
    ctx.ellipse(-9, 6 - h * 0.5, 10, 5, -0.6, 0, Math.PI * 2);
    ctx.ellipse(9, 2 - h * 0.6, 10, 5, 0.6, 0, Math.PI * 2);
    ctx.fill();
    if (key === 'sunflower') {
      const r = stage < 2 ? 5 : stage === 2 ? 9 : 13;
      ctx.fillStyle = '#ffc93c';
      for (let p = 0; p < 8; p++) {
        const a = (p / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.ellipse(Math.cos(a) * (r + 4), 18 - h + Math.sin(a) * (r + 4), 5, 3, a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#7a4a12';
      ctx.beginPath();
      ctx.arc(0, 18 - h, r * 0.75, 0, Math.PI * 2);
      ctx.fill();
    } else {
      if (stage >= 2) {
        ctx.fillStyle = '#ffd94d';
        roundRect(ctx, -6, -6 - h * 0.4, 12, 22, 6);
        ctx.fill();
      }
    }
  } else if (stage === 0) {
    // Sprout: two small leaves.
    ctx.fillStyle = crop.leaf;
    ctx.beginPath();
    ctx.ellipse(-6, 2, 7, 4, -0.5, 0, Math.PI * 2);
    ctx.ellipse(6, 2, 7, 4, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 10);
    ctx.lineTo(0, 0);
    ctx.stroke();
  } else if (stage === 1) {
    ctx.fillStyle = crop.leaf;
    ctx.beginPath();
    ctx.arc(-6, 4, 9, 0, Math.PI * 2);
    ctx.arc(7, 2, 10, 0, Math.PI * 2);
    ctx.arc(0, -4, 9, 0, Math.PI * 2);
    ctx.fill();
  } else if (stage === 2) {
    ctx.fillStyle = crop.leaf;
    ctx.beginPath();
    ctx.arc(-10, 6, 11, 0, Math.PI * 2);
    ctx.arc(10, 4, 12, 0, Math.PI * 2);
    ctx.arc(0, -6, 12, 0, Math.PI * 2);
    ctx.fill();
    // Buds: the crop's colour peeking out.
    ctx.fillStyle = crop.color;
    ctx.beginPath();
    ctx.arc(-6, -2, 4, 0, Math.PI * 2);
    ctx.arc(8, 0, 4, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Mature: the full crop, distinct per kind.
    if (key === 'carrot') {
      ctx.fillStyle = crop.leaf;
      ctx.beginPath();
      ctx.ellipse(-8, -12, 5, 12, -0.4, 0, Math.PI * 2);
      ctx.ellipse(0, -14, 5, 13, 0, 0, Math.PI * 2);
      ctx.ellipse(8, -12, 5, 12, 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = crop.color;
      ctx.beginPath();
      ctx.moveTo(-9, -2);
      ctx.lineTo(9, -2);
      ctx.lineTo(0, 20);
      ctx.closePath();
      ctx.fill();
    } else if (key === 'pumpkin') {
      ctx.fillStyle = crop.color;
      ctx.beginPath();
      ctx.ellipse(0, 6, 26, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#d96a00';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-10, -8);
      ctx.quadraticCurveTo(-12, 6, -10, 20);
      ctx.moveTo(10, -8);
      ctx.quadraticCurveTo(12, 6, 10, 20);
      ctx.stroke();
      ctx.strokeStyle = crop.leaf;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, -10);
      ctx.quadraticCurveTo(4, -18, 10, -16);
      ctx.stroke();
    } else if (key === 'tomato' || key === 'strawberry') {
      ctx.fillStyle = crop.leaf;
      ctx.beginPath();
      ctx.arc(-11, 6, 12, 0, Math.PI * 2);
      ctx.arc(11, 4, 13, 0, Math.PI * 2);
      ctx.arc(0, -6, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = crop.color;
      const spots = key === 'tomato' ? [[-9, 2, 6], [9, 6, 6], [1, -6, 5]] : [[-9, 2, 3.5], [9, 6, 3.5], [1, -6, 3.5], [-1, 8, 3]];
      for (const [sx, sy, sr] of spots) {
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (key === 'kale' || key === 'lettuce') {
      ctx.fillStyle = crop.color;
      for (const [lx, ly, lr] of [[-11, 6, 11], [11, 4, 12], [0, -7, 12], [-2, 10, 10]]) {
        ctx.beginPath();
        ctx.arc(lx, ly, lr, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = 'rgba(0,0,0,0.15)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 2, 14, 0.4, 2.4);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawPlot(ctx, world, i, style) {
  const p = world.plots[i];
  const { x, y } = plotXY(i);
  const cx = x + PLOT / 2;
  const cy = y + PLOT / 2;
  if (p.state === BARE) {
    ctx.fillStyle = 'rgba(0,0,0,0.08)';
    roundRect(ctx, x, y, PLOT, PLOT, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    roundRect(ctx, x + 3, y + 3, PLOT - 6, PLOT - 6, 8);
    ctx.stroke();
    ctx.setLineDash([]);
    return;
  }
  ctx.fillStyle = style.soil;
  roundRect(ctx, x, y, PLOT, PLOT, 10);
  ctx.fill();
  ctx.fillStyle = style.soilDark;
  for (let f = 0; f < 3; f++) {
    ctx.fillRect(x + 8, y + 16 + f * 26, PLOT - 16, 4);
  }
  if (p.state === WILTED) {
    ctx.strokeStyle = '#5a3a1a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - 12, cy + 12);
    ctx.lineTo(cx - 4, cy - 6);
    ctx.lineTo(cx + 6, cy + 8);
    ctx.lineTo(cx + 14, cy - 10);
    ctx.stroke();
    ctx.fillStyle = '#8a6a3a';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('wilted — click to clear', cx, y + PLOT - 8);
    return;
  }
  if (p.state === CROP) {
    const crop = CROPS[p.crop];
    const stage = Math.min(crop.stages, Math.floor((p.growth / 100) * crop.stages));
    drawCrop(ctx, p.crop, stage, cx, cy + 4, p.growth >= 100);
    if (p.growth >= 100) {
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('READY', cx, y + 16);
    }
  }
  // Moisture bar under the soil.
  const mw = PLOT - 16;
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(x + 8, y + PLOT - 10, mw, 5);
  ctx.fillStyle = p.moisture >= 20 ? '#4db2ff' : '#e05a3a';
  ctx.fillRect(x + 8, y + PLOT - 10, mw * (p.moisture / 100), 5);
  if (p.moisture < 20 && p.state === CROP) {
    ctx.strokeStyle = 'rgba(60,30,10,0.7)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x + 12, y + 8);
    ctx.lineTo(x + 26, y + 20);
    ctx.lineTo(x + 20, y + 30);
    ctx.stroke();
  }
  if (p.pest) {
    const bob = Math.sin(world.time * 6 + i) * 2;
    ctx.fillStyle = '#3a2a1a';
    ctx.beginPath();
    ctx.arc(cx + 14, cy - 14 + bob, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#3a2a1a';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx + 10, cy - 20 + bob);
    ctx.lineTo(cx + 7, cy - 26 + bob);
    ctx.moveTo(cx + 17, cy - 20 + bob);
    ctx.lineTo(cx + 20, cy - 26 + bob);
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', cx + 14, cy - 30 + bob);
  }
}

function drawGardener(ctx, world) {
  const g = world.gardener;
  const x = g.x;
  const y = g.y;
  ctx.save();
  ctx.translate(x, y);
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ctx.beginPath();
  ctx.ellipse(0, 14, 16, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  const bob = g.moving ? Math.sin(world.time * 12) * 1.5 : 0;
  // Body (blue overalls).
  ctx.fillStyle = '#3b6ea5';
  roundRect(ctx, -11, -4 + bob, 22, 20, 8);
  ctx.fill();
  // Head + straw hat.
  ctx.fillStyle = '#f2c79b';
  ctx.beginPath();
  ctx.arc(0, -12 + bob, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8c85a';
  ctx.beginPath();
  ctx.ellipse(0, -17 + bob, 15, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d9b23c';
  ctx.beginPath();
  ctx.arc(0, -18 + bob, 8, Math.PI, 0);
  ctx.fill();
  // Watering can, held out in the facing direction.
  const dir = g.face;
  const tilt = g.watering > 0 ? -0.7 : -0.25;
  ctx.save();
  ctx.translate(dir * 14, 2 + bob);
  ctx.rotate(tilt * dir);
  ctx.fillStyle = '#7d9bb5';
  roundRect(ctx, -2, -8, 16, 12, 4);
  ctx.fill();
  ctx.fillStyle = '#5d7f9e';
  ctx.fillRect(12, -6, 10, 3);
  ctx.fillStyle = '#4a6a86';
  ctx.beginPath();
  ctx.arc(20, -4, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Droplets while watering.
  if (g.watering > 0) {
    ctx.fillStyle = '#5db8ff';
    for (let d = 0; d < 6; d++) {
      const dx = dir * (24 + d * 5);
      const dy = 4 + ((world.time * 90 + d * 13) % 34);
      ctx.beginPath();
      ctx.arc(dx, dy, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawPond(ctx, world) {
  ctx.fillStyle = '#5db8e8';
  ctx.beginPath();
  ctx.ellipse(POND.x + POND.w / 2, POND.y + POND.h / 2, POND.w / 2, POND.h / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#2f7fb5';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(POND.x + POND.w / 2, POND.y + POND.h / 2, POND.w / 2 - 4, POND.h / 2 - 4, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 2;
  for (let r = 0; r < 2; r++) {
    const rr = 20 + r * 26 + ((world.time * 8) % 26);
    ctx.beginPath();
    ctx.ellipse(POND.x + POND.w / 2, POND.y + POND.h / 2, rr, rr * 0.55, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = '#1d4a66';
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('POND — refill can', POND.x + POND.w / 2, POND.y + POND.h - 10);
}

function drawStall(ctx, world) {
  ctx.fillStyle = '#8a5a3b';
  roundRect(ctx, STALL.x, STALL.y + 60, STALL.w, STALL.h - 60, 8);
  ctx.fill();
  ctx.fillStyle = '#6f4529';
  ctx.fillRect(STALL.x, STALL.y + 60, STALL.w, 10);
  // Striped awning.
  for (let s = 0; s < 6; s++) {
    ctx.fillStyle = s % 2 === 0 ? '#e84a4a' : '#f5f0dc';
    ctx.fillRect(STALL.x + s * 37, STALL.y + 24, 37, 36);
  }
  ctx.fillStyle = '#5d3a1e';
  ctx.fillRect(STALL.x - 4, STALL.y + 20, STALL.w + 8, 8);
  // Counter goods: seed packets + basket.
  for (let s = 0; s < 4; s++) {
    ctx.fillStyle = CROPS[POUCH[s]].color;
    roundRect(ctx, STALL.x + 16 + s * 50, STALL.y + 76, 36, 26, 4);
    ctx.fill();
  }
  ctx.fillStyle = '#2f3b2c';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SEED STALL', STALL.x + STALL.w / 2, STALL.y + 128);
  ctx.font = '13px sans-serif';
  ctx.fillText('click to sell · B to shop', STALL.x + STALL.w / 2, STALL.y + 150);
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText(`Basket: ${world.basketCount}/${20}`, STALL.x + STALL.w / 2, STALL.y + STALL.h - 8);
}

function drawCompostAndSign(ctx, world) {
  ctx.fillStyle = '#7a5230';
  roundRect(ctx, COMPOST.x, COMPOST.y, COMPOST.w, COMPOST.h, 8);
  ctx.fill();
  ctx.fillStyle = '#4c8a2f';
  ctx.beginPath();
  ctx.ellipse(COMPOST.x + COMPOST.w / 2, COMPOST.y + 12, 34, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2f3b2c';
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('COMPOST', COMPOST.x + COMPOST.w / 2, COMPOST.y + COMPOST.h - 12);
  ctx.fillStyle = '#6f4529';
  ctx.fillRect(SIGN.x + SIGN.w / 2 - 3, SIGN.y + 20, 6, SIGN.h - 20);
  ctx.fillStyle = '#a4713e';
  roundRect(ctx, SIGN.x, SIGN.y, SIGN.w, 34, 6);
  ctx.fill();
  ctx.fillStyle = '#fff8e0';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('BLOOMSTEAD', SIGN.x + SIGN.w / 2, SIGN.y + 22);
}

function drawWeather(ctx, world, style) {
  const kind = world.weather.kind;
  if (kind === 'rain') {
    ctx.strokeStyle = 'rgba(120,170,220,0.6)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 40; i++) {
      const x = scatter(i, world.time, 1) * FIELD_W;
      const y = ((scatter(i, world.time, 2) * FIELD_H) + world.time * 320) % FIELD_H;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 4, y + 16);
      ctx.stroke();
    }
  } else if (kind === 'snow') {
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    for (let i = 0; i < 60; i++) {
      const x = (scatter(i, world.time, 3) * FIELD_W + Math.sin(world.time + i) * 12 + FIELD_W) % FIELD_W;
      const y = ((scatter(i, world.time, 4) * FIELD_H) + world.time * 40) % FIELD_H;
      ctx.beginPath();
      ctx.arc(x, y, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (kind === 'leaves') {
    for (let i = 0; i < 24; i++) {
      const x = (scatter(i, world.time, 5) * FIELD_W + world.time * 18) % FIELD_W;
      const y = ((scatter(i, world.time, 6) * FIELD_H) + world.time * 55) % FIELD_H;
      ctx.fillStyle = i % 3 === 0 ? '#e07830' : i % 3 === 1 ? '#d9a441' : '#b5502a';
      ctx.beginPath();
      ctx.ellipse(x, y, 6, 3.5, Math.sin(world.time * 2 + i), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Bees / butterflies drifting across the garden.
  for (const b of world.bees) {
    ctx.fillStyle = world.season === 3 ? 'rgba(255,255,255,0.8)' : '#3a2a1a';
    ctx.beginPath();
    ctx.arc(b.x, b.y, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.beginPath();
    ctx.ellipse(b.x - 3, b.y - 3, 4, 2.5, -0.6, 0, Math.PI * 2);
    ctx.ellipse(b.x + 3, b.y - 3, 4, 2.5, 0.6, 0, Math.PI * 2);
    ctx.fill();
  }
  // Seasonal tint wash.
  ctx.fillStyle = style.tint;
  ctx.fillRect(0, HUD_H, FIELD_W, FIELD_H - HUD_H);
}

function drawHUD(ctx, world, style) {
  ctx.fillStyle = HUD_BG;
  ctx.fillRect(0, 0, FIELD_W, HUD_H);
  ctx.fillStyle = HUD_TEXT;
  ctx.textAlign = 'left';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillStyle = GOLD;
  ctx.fillText(`\u{1FA99} ${world.coins}`, 16, 28);
  ctx.fillStyle = HUD_TEXT;
  ctx.font = '13px sans-serif';
  ctx.fillText(`earned ${world.earned}`, 16, 50);
  // Keep four readable slots on screen; follow the selected shortcut.
  const pageSize = 4;
  const first = Math.floor(world.selected / pageSize) * pageSize;
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText(`SEEDS · 1–${POUCH.length} to choose · Q to cycle`, 150, 20);
  for (let s = first; s < Math.min(first + pageSize, POUCH.length); s++) {
    const key = POUCH[s];
    const x = 150 + (s - first) * 80;
    ctx.fillStyle = s === world.selected ? '#5d7355' : '#222c20';
    roundRect(ctx, x, 26, 76, 30, 6);
    ctx.fill();
    if (s === world.selected) {
      ctx.strokeStyle = GOLD;
      ctx.lineWidth = 2;
      roundRect(ctx, x, 26, 76, 30, 6);
      ctx.stroke();
    }
    ctx.fillStyle = CROPS[key].color;
    ctx.beginPath();
    ctx.arc(x + 12, 41, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = HUD_TEXT;
    ctx.font = '12px sans-serif';
    ctx.fillText(`${s + 1} ${CROPS[key].name}`, x + 22, 38, 51);
    ctx.fillStyle = HUD_MUTED;
    ctx.fillText(`x${world.seeds[key]}`, x + 22, 52);
  }
  // Basket.
  const bx = 478;
  ctx.fillStyle = '#222c20';
  roundRect(ctx, bx, 12, 120, 40, 8);
  ctx.fill();
  ctx.fillStyle = '#c98f3d';
  ctx.beginPath();
  ctx.arc(bx + 20, 34, 10, 0, Math.PI);
  ctx.fill();
  ctx.fillStyle = HUD_TEXT;
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText(`Basket ${world.basketCount}/${20}`, bx + 36, 32);
  ctx.fillStyle = HUD_MUTED;
  ctx.font = '12px sans-serif';
  ctx.fillText('H to sell', bx + 36, 48);
  // Watering can level.
  const cx0 = 616;
  ctx.fillStyle = HUD_TEXT;
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('CAN', cx0, 20);
  ctx.fillStyle = '#222c20';
  ctx.fillRect(cx0, 26, 110, 12);
  ctx.fillStyle = '#4db2ff';
  ctx.fillRect(cx0, 26, 110 * (world.can / 10), 12);
  ctx.fillStyle = HUD_MUTED;
  ctx.font = '12px sans-serif';
  ctx.fillText(`${world.can}/10`, cx0, 52);
  // Season calendar strip.
  const calX = 746;
  ctx.fillStyle = '#222c20';
  roundRect(ctx, calX, 8, 330, 48, 8);
  ctx.fill();
  ctx.fillStyle = HUD_TEXT;
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText(`${SEASON_ICONS[world.season]} ${SEASON_NAMES[world.season]}`, calX + 12, 28);
  ctx.font = '13px sans-serif';
  ctx.fillText(`Day ${world.day + 1}/${DAYS_PER_SEASON}`, calX + 12, 48);
  for (let d = 0; d < DAYS_PER_SEASON; d++) {
    ctx.fillStyle = d === world.day ? GOLD : d < world.day ? '#5d7355' : '#3a4636';
    ctx.beginPath();
    ctx.arc(calX + 170 + d * 20, 26, d === world.day ? 8 : 6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = HUD_MUTED;
  ctx.font = '12px sans-serif';
  ctx.fillText(`next: ${SEASON_NAMES[(world.season + 1) % 4]}`, calX + 170, 48);
  // Score + level.
  ctx.fillStyle = HUD_TEXT;
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`Score ${scoreOf(world)}`, FIELD_W - 16, 28);
  ctx.fillStyle = HUD_MUTED;
  ctx.font = '13px sans-serif';
  ctx.fillText(`Garden Lv ${world.level} · ${world.harvests} harvests`, FIELD_W - 16, 48);
  ctx.textAlign = 'left';
}

function drawBanner(ctx, text) {
  const w = ctx.measureText(text).width + 48;
  ctx.fillStyle = 'rgba(20,26,18,0.85)';
  roundRect(ctx, (FIELD_W - w) / 2, HUD_H + 12, w, 36, 18);
  ctx.fill();
  ctx.fillStyle = HUD_TEXT;
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(text, FIELD_W / 2, HUD_H + 36);
  ctx.textAlign = 'left';
}

function drawPanel(ctx, title, lines, accent) {
  const w = 560;
  const h = 120 + lines.length * 26;
  const x = (FIELD_W - w) / 2;
  const y = (FIELD_H - h) / 2;
  ctx.fillStyle = PANEL_BG;
  roundRect(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 14);
  ctx.stroke();
  ctx.fillStyle = accent || GOLD;
  ctx.font = 'bold 26px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, FIELD_W / 2, y + 46);
  ctx.fillStyle = HUD_TEXT;
  ctx.font = '16px sans-serif';
  lines.forEach((line, i) => {
    ctx.fillText(line, FIELD_W / 2, y + 84 + i * 26);
  });
  ctx.textAlign = 'left';
}

function drawShop(ctx, world) {
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(0, HUD_H, FIELD_W, FIELD_H - HUD_H);
  ctx.fillStyle = PANEL_BG;
  roundRect(ctx, SHOP.x, SHOP.y, SHOP.w, SHOP.h, 14);
  ctx.fill();
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 2;
  roundRect(ctx, SHOP.x, SHOP.y, SHOP.w, SHOP.h, 14);
  ctx.stroke();
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 22px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`Seed Shop — ${world.coins} coins`, SHOP.x + SHOP.w / 2, SHOP.y + 36);
  ctx.fillStyle = HUD_MUTED;
  ctx.font = '13px sans-serif';
  ctx.fillText('Click a row to buy one seed · B or click outside to close', SHOP.x + SHOP.w / 2, SHOP.y + 58);
  CROP_ORDER.forEach((key, i) => {
    const crop = CROPS[key];
    const y = SHOP.rowY + i * SHOP.rowH;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.15)';
    ctx.fillRect(SHOP.x + 12, y, SHOP.w - 24, SHOP.rowH - 4);
    ctx.fillStyle = crop.color;
    ctx.beginPath();
    ctx.arc(SHOP.x + 34, y + 25, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = HUD_TEXT;
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`[${POUCH.indexOf(key) + 1}] ${crop.name}`, SHOP.x + 56, y + 22);
    ctx.fillStyle = HUD_MUTED;
    ctx.font = '12px sans-serif';
    const seasonNote = crop.hardy ? 'grows in winter' : `loves ${SEASON_NAMES[crop.season]}`;
    ctx.fillText(`sells ${crop.sell} · ${crop.matureS}s to grow · ${seasonNote}`, SHOP.x + 56, y + 40);
    ctx.fillStyle = GOLD;
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`${crop.seed} coins · own ${world.seeds[key]}`, SHOP.x + SHOP.w - 20, y + 30);
  });
  ctx.textAlign = 'left';
}

// The one entry point: paint the whole frame for the given screen.
export function render(ctx, world, screen) {
  const style = SEASON_STYLE[world.season];
  ctx.clearRect(0, 0, FIELD_W, FIELD_H);
  // Sky + grass.
  ctx.fillStyle = style.sky;
  ctx.fillRect(0, HUD_H, FIELD_W, FIELD_H - HUD_H);
  ctx.fillStyle = style.grass;
  ctx.fillRect(0, HUD_H, FIELD_W, FIELD_H - HUD_H);
  // Mown stripes on the lawn.
  ctx.fillStyle = style.grassDark;
  for (let s = 0; s < 4; s++) {
    ctx.fillRect(0, HUD_H + 80 + s * 150, FIELD_W, 40);
  }
  // Paths between the beds and the buildings.
  ctx.fillStyle = style.path;
  ctx.fillRect(GRID_X - 12, GRID_Y - 12, PLOT_COLS * (PLOT + PLOT_GAP) + 16, PLOT_ROWS * (PLOT + PLOT_GAP) + 16);
  // Plots.
  for (let i = 0; i < world.plots.length; i++) drawPlot(ctx, world, i, style);
  drawPond(ctx, world);
  drawStall(ctx, world);
  drawCompostAndSign(ctx, world);
  drawGardener(ctx, world);
  drawWeather(ctx, world, style);
  drawHUD(ctx, world, style);

  if (world.messageT > 0 && world.message) drawBanner(ctx, world.message);

  if (screen === 'title') {
    ctx.fillStyle = 'rgba(20,30,18,0.55)';
    ctx.fillRect(0, HUD_H, FIELD_W, FIELD_H - HUD_H);
    drawPanel(ctx, 'BLOOMSTEAD', [
      'A cozy garden through four seasons.',
      'Till · Sow · Water · Harvest · Sell',
      `WASD move · click a plot to work it · 1–${POUCH.length} choose seeds`,
      'E water · H sell · B shop · P pause · M mute',
      '',
      'Press Space or click to start',
    ], '#8fd14f');
  } else if (screen === 'paused') {
    ctx.fillStyle = 'rgba(20,30,18,0.55)';
    ctx.fillRect(0, HUD_H, FIELD_W, FIELD_H - HUD_H);
    drawPanel(ctx, 'Paused', ['Take a breath. The garden waits.', '', 'P / Esc to resume · R to restart'], GOLD);
  } else if (screen === 'report' && world.report) {
    const r = world.report;
    drawPanel(ctx, `${r.season} Season Report`, [
      `Harvests: ${r.harvests} · Coins earned: ${r.earned}`,
      `Garden level ${world.level} · Total harvests ${world.harvests}`,
      '',
      `${r.next} is coming — new crops love the new season.`,
      '',
      'Press Space or click to keep gardening',
    ], '#ffcf4d');
  }
  if (world.shopOpen && screen === 'play') drawShop(ctx, world);
}
