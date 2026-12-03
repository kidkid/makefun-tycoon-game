// Lantern Street Tycoon — all drawing: the night street, the stalls, the customers,
// the HUD strip, the build/staff/profit panels and the title and end screens.
// Every clickable rectangle is registered into ui.buttons as it is drawn, so the
// input layer can answer clicks without knowing the layout. Nothing here changes
// the simulation; it only paints state.

import {
  BUILDINGS, DAY_SECONDS, FIELD, FONT, MAX_DAY, PALETTE, WIN_NET_WORTH,
  buildingById, capacityAt, incomeAt, sellValue, serveSeconds, upgradeCost,
} from './config.js';
import { STAFF } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PROFIT = 'profit';
export const SCREEN_WIN = 'win';
export const SCREEN_LOSE = 'lose';

const W = FIELD.width;
const H = FIELD.height;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function button(ctx, ui, id, x, y, w, h, label, opts = {}) {
  const active = opts.active ?? false;
  ctx.fillStyle = active ? PALETTE.gold : (opts.color ?? '#3d3457');
  roundRect(ctx, x, y, w, h, 8);
  ctx.fill();
  ctx.strokeStyle = active ? '#fff2c9' : PALETTE.panelEdge;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = active ? '#241d38' : PALETTE.text;
  ctx.font = `bold ${opts.fontSize ?? 15}px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + h / 2 + 1);
  ui.buttons.push({ id, x, y, w, h });
}

function panel(ctx, x, y, w, h, title) {
  ctx.fillStyle = 'rgba(10, 6, 24, 0.62)';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  ctx.stroke();
  if (title) {
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 22px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(title, x + 24, y + 38);
  }
}

function drawLantern(ctx, x, y, scale, sway) {
  ctx.save();
  ctx.translate(x + Math.sin(sway) * 3, y);
  ctx.scale(scale, scale);
  ctx.strokeStyle = '#8a7a3a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -26);
  ctx.lineTo(0, -14);
  ctx.stroke();
  ctx.fillStyle = '#ff5a4e';
  ctx.beginPath();
  ctx.ellipse(0, 0, 16, 19, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffb03a';
  ctx.beginPath();
  ctx.ellipse(0, 0, 9, 19, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ff5a4e';
  ctx.fillRect(-7, -24, 14, 6);
  ctx.fillRect(-7, 18, 14, 6);
  ctx.restore();
}

function drawStreet(ctx, state, t) {
  // Night sky, stars, moon, and a distant skyline with lit windows.
  const sky = ctx.createLinearGradient(0, 0, 0, 460);
  sky.addColorStop(0, PALETTE.skyTop);
  sky.addColorStop(1, PALETTE.sky);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#f5efe0';
  for (let i = 0; i < 40; i += 1) {
    const sx = (i * 317) % W;
    const sy = (i * 173) % 120 + 8;
    ctx.globalAlpha = 0.35 + ((i * 7) % 10) / 18;
    ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.globalAlpha = 1;
  // Moon, top right, with a soft halo.
  const moonGlow = ctx.createRadialGradient(1170, 100, 6, 1170, 100, 58);
  moonGlow.addColorStop(0, 'rgba(247, 232, 176, 0.55)');
  moonGlow.addColorStop(1, 'rgba(247, 232, 176, 0)');
  ctx.fillStyle = moonGlow;
  ctx.fillRect(1100, 30, 140, 140);
  ctx.fillStyle = PALETTE.moon;
  ctx.beginPath();
  ctx.arc(1170, 100, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(214, 196, 138, 0.7)';
  ctx.beginPath();
  ctx.arc(1162, 94, 5, 0, Math.PI * 2);
  ctx.arc(1178, 108, 4, 0, Math.PI * 2);
  ctx.arc(1172, 88, 3, 0, Math.PI * 2);
  ctx.fill();
  // Skyline silhouette: dark rooftops with warm lit windows, behind the lanterns.
  ctx.fillStyle = PALETTE.skyline;
  const skyline = [
    [0, 108, 90, 32], [90, 96, 70, 44], [160, 112, 110, 28], [270, 100, 80, 40],
    [350, 116, 120, 24], [470, 104, 70, 36], [540, 118, 100, 22], [640, 100, 90, 40],
    [730, 114, 110, 26], [840, 102, 80, 38], [920, 116, 120, 24], [1040, 106, 90, 34],
    [1130, 118, 150, 22],
  ];
  for (const [bx, by, bw, bh] of skyline) ctx.fillRect(bx, by, bw, bh);
  ctx.fillStyle = PALETTE.windowLit;
  for (let i = 0; i < 46; i += 1) {
    const wx = (i * 173 + 41) % 1240 + 8;
    const wy = 106 + ((i * 37) % 3) * 9;
    ctx.globalAlpha = 0.5 + ((i * 11) % 10) / 20;
    ctx.fillRect(wx, wy, 4, 6);
  }
  ctx.globalAlpha = 1;
  // A string of lanterns over the street, each with a warm glow.
  ctx.strokeStyle = '#5a4a72';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 84);
  ctx.quadraticCurveTo(W / 2, 108, W, 84);
  ctx.stroke();
  for (let i = 0; i < 9; i += 1) {
    const lx = 60 + i * 145;
    const ly = 84 + Math.sin((lx / W) * Math.PI) * 20;
    const glow = ctx.createRadialGradient(lx, ly + 22, 4, lx, ly + 22, 46);
    glow.addColorStop(0, PALETTE.glowWarm);
    glow.addColorStop(1, 'rgba(255, 176, 58, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(lx - 46, ly - 24, 92, 92);
    drawLantern(ctx, lx, ly + 22, 0.95, t * 0.8 + i);
  }

  // Ground, sidewalks and the road.
  ctx.fillStyle = PALETTE.ground;
  ctx.fillRect(0, 140, W, H - 140);
  // Warm light pools on the ground under the lanterns.
  for (let i = 0; i < 9; i += 1) {
    const lx = 60 + i * 145;
    const pool = ctx.createRadialGradient(lx, 158, 4, lx, 158, 70);
    pool.addColorStop(0, 'rgba(255, 176, 58, 0.13)');
    pool.addColorStop(1, 'rgba(255, 176, 58, 0)');
    ctx.fillStyle = pool;
    ctx.beginPath();
    ctx.ellipse(lx, 158, 70, 16, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = PALETTE.sidewalk;
  ctx.fillRect(0, 300, W, 26);
  ctx.fillRect(0, 444, W, 26);
  ctx.fillStyle = PALETTE.road;
  ctx.fillRect(0, 326, W, 118);
  ctx.strokeStyle = PALETTE.roadLine;
  ctx.lineWidth = 3;
  ctx.setLineDash([26, 22]);
  ctx.beginPath();
  ctx.moveTo(0, 385);
  ctx.lineTo(W, 385);
  ctx.stroke();
  ctx.setLineDash([]);

  // Plots.
  for (let i = 0; i < state.plots.length; i += 1) {
    drawPlot(ctx, state, state.plots[i], i, t);
  }
}

function drawPlot(ctx, state, plot, index, t) {
  const { x, y, w, h } = plot;
  if (!plot.building) {
    ctx.fillStyle = PALETTE.plotEmpty;
    roundRect(ctx, x, y, w, h, 10);
    ctx.fill();
    // On the first night the empty plots pulse gently: build here.
    if (state.day === 1) {
      const pulse = 0.45 + 0.3 * Math.sin(t * 3 + index);
      ctx.strokeStyle = `rgba(246, 196, 83, ${pulse.toFixed(2)})`;
      ctx.lineWidth = 3;
    } else {
      ctx.strokeStyle = PALETTE.plotBorder;
      ctx.lineWidth = 2;
    }
    ctx.setLineDash([8, 6]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = state.day === 1 ? PALETTE.gold : PALETTE.muted;
    ctx.font = `bold 15px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(state.day === 1 ? '👆 BUILD HERE' : 'EMPTY PLOT', x + w / 2, y + h / 2 - 8);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `13px ${FONT}`;
    ctx.fillText('click to build', x + w / 2, y + h / 2 + 14);
    return;
  }
  const def = buildingById(plot.building.type);
  const level = plot.building.level;
  // Drop shadow under the stall.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  roundRect(ctx, x + 12, y + h - 36, w - 24, 12, 6);
  ctx.fill();
  // Building body: a coloured block with a roof, distinct per type.
  ctx.fillStyle = def.color;
  roundRect(ctx, x + 8, y + 34, w - 16, h - 42, 8);
  ctx.fill();
  // Striped awning under the roofline.
  ctx.save();
  roundRect(ctx, x + 8, y + 34, w - 16, 16, 8);
  ctx.clip();
  for (let s = 0; s < 8; s += 1) {
    ctx.fillStyle = s % 2 === 0 ? 'rgba(245, 239, 224, 0.85)' : def.color;
    ctx.fillRect(x + 8 + s * ((w - 16) / 8), y + 34, (w - 16) / 8 + 1, 16);
  }
  ctx.restore();
  // Warm-lit windows on the body.
  ctx.fillStyle = PALETTE.windowLit;
  ctx.globalAlpha = 0.9;
  roundRect(ctx, x + 22, y + 58, 34, 26, 4);
  ctx.fill();
  roundRect(ctx, x + w - 56, y + 58, 34, 26, 4);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = def.roof;
  if (def.id === 'hotpot') {
    ctx.beginPath();
    ctx.arc(x + w / 2, y + 40, 52, Math.PI, 0);
    ctx.fill();
  } else if (def.id === 'arcade') {
    roundRect(ctx, x + 8, y + 12, w - 16, 26, 6);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.moveTo(x + 8, y + 38);
    ctx.lineTo(x + w / 2, y + 10);
    ctx.lineTo(x + w - 8, y + 38);
    ctx.closePath();
    ctx.fill();
  }
  // A tiny lantern hangs from the roof corner.
  drawLantern(ctx, x + w - 26, y + 30, 0.5, t * 0.9 + index);
  // Neon sign strip for the arcade, steam for the noodle cart and hotpot.
  if (def.id === 'arcade') {
    ctx.fillStyle = Math.floor(t * 2) % 2 === 0 ? '#ff5ad0' : '#39d0d8';
    ctx.font = 'bold 15px ' + FONT;
    ctx.textAlign = 'center';
    ctx.fillText('★ ARCADE ★', x + w / 2, y + 31);
  }
  if (def.id === 'noodle' || def.id === 'hotpot') {
    ctx.strokeStyle = 'rgba(245,239,224,0.7)';
    ctx.lineWidth = 3;
    for (let s = 0; s < 3; s += 1) {
      const sx = x + w / 2 - 24 + s * 24;
      const sway = Math.sin(t * 2 + s * 2) * 5;
      ctx.beginPath();
      ctx.moveTo(sx, y + 34);
      ctx.quadraticCurveTo(sx + sway, y + 18, sx - sway, y + 2);
      ctx.stroke();
    }
  }
  ctx.font = '44px ' + FONT;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(def.emoji, x + w / 2, y + 96);
  // One name line: English + Chinese, then the level stars.
  ctx.fillStyle = PALETTE.text;
  ctx.font = `bold 15px ${FONT}`;
  ctx.fillText(`${def.name} · ${def.cn}`, x + w / 2, y + h - 32);
  ctx.font = `12px ${FONT}`;
  ctx.fillStyle = PALETTE.gold;
  ctx.fillText(`Lv${level}  ${'★'.repeat(level)}${'☆'.repeat(3 - level)}`, x + w / 2, y + h - 14);
  // Queue dots: one per waiting customer.
  const q = plot.building.queue.length;
  for (let i = 0; i < q; i += 1) {
    ctx.fillStyle = '#f5efe0';
    ctx.beginPath();
    ctx.arc(x + 24 + i * 16, y + h - 52, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  if (plot.building.serveTimer > 0 && q > 0) {
    // Serve progress bar just under the awning: the front customer is being served.
    const total = serveSeconds(level, state.staff.cook);
    const frac = Math.min(1, plot.building.serveTimer / total);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    roundRect(ctx, x + 20, y + 52, w - 40, 6, 3);
    ctx.fill();
    ctx.fillStyle = PALETTE.gold;
    if (frac > 0) {
      roundRect(ctx, x + 20, y + 52, (w - 40) * frac, 6, 3);
      ctx.fill();
    }
  }
}

function drawCustomer(ctx, customer, t) {
  const bob = Math.sin(customer.bob) * 2;
  const x = customer.x;
  const y = customer.y + bob;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(x, customer.y + 14, 10, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  // Feet: two little steps that alternate with the walk bob.
  const stepPhase = Math.sin(customer.bob);
  ctx.fillStyle = '#241d38';
  ctx.beginPath();
  ctx.ellipse(x - 4, customer.y + 12 + Math.max(0, stepPhase) * 2, 3.5, 2.5, 0, 0, Math.PI * 2);
  ctx.ellipse(x + 4, customer.y + 12 + Math.max(0, -stepPhase) * 2, 3.5, 2.5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Body: a little capsule coat, then the head.
  ctx.fillStyle = customer.color;
  roundRect(ctx, x - 8, y - 8, 16, 20, 8);
  ctx.fill();
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath();
  ctx.arc(x, y - 13, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2b2340';
  ctx.beginPath();
  ctx.arc(x, y - 16, 7, Math.PI, 0);
  ctx.fill();
  // Patience ring over queueing customers: green when patient, red when about to leave.
  if (customer.state === 'queue') {
    const frac = Math.max(0, Math.min(1, customer.patience / 28));
    const ringColor = frac > 0.5 ? '#7ed957' : frac > 0.25 ? '#f6c453' : '#e2574c';
    ctx.strokeStyle = ringColor;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(x, y - 13, 12, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac);
    ctx.stroke();
  }
  // Mood icon.
  if (customer.mood === 'happy') {
    ctx.font = '15px ' + FONT;
    ctx.textAlign = 'center';
    ctx.fillText('😊', x, y - 26);
  } else if (customer.mood === 'angry') {
    ctx.font = '15px ' + FONT;
    ctx.textAlign = 'center';
    ctx.fillText('😠', x, y - 26);
  }
  if (customer.state === 'serving') {
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 12px ' + FONT;
    ctx.textAlign = 'center';
    ctx.fillText('💰', x, y - 26);
  }
}

function drawParticles(ctx, state) {
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, Math.min(1, p.life / p.maxLife));
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f6c453';
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * 0.45, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawFloats(ctx, state) {
  ctx.font = 'bold 16px ' + FONT;
  ctx.textAlign = 'center';
  for (const f of state.floats) {
    ctx.globalAlpha = Math.max(0, Math.min(1, f.life));
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}

function drawHud(ctx, state, ui) {
  ctx.fillStyle = '#17102a';
  ctx.fillRect(0, 0, W, 64);
  ctx.fillStyle = PALETTE.panelEdge;
  ctx.fillRect(0, 63, W, 1);
  ctx.textBaseline = 'alphabetic';

  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 22px ' + FONT;
  ctx.fillText(`💰 $${Math.floor(state.money).toLocaleString('en-US')}`, 16, 30);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '12px ' + FONT;
  ctx.fillText('cash', 16, 50);

  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 20px ' + FONT;
  ctx.fillText(`Day ${state.day} / ${MAX_DAY}`, 210, 28);
  // Day progress bar.
  ctx.fillStyle = '#3d3457';
  roundRect(ctx, 210, 36, 130, 10, 5);
  ctx.fill();
  ctx.fillStyle = PALETTE.gold;
  const prog = Math.min(1, state.dayTime / DAY_SECONDS);
  if (prog > 0) {
    roundRect(ctx, 210, 36, 130 * prog, 10, 5);
    ctx.fill();
  }

  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 18px ' + FONT;
  ctx.fillText(`⭐ ${Math.round(state.reputation)} rep`, 370, 28);
  ctx.font = '13px ' + FONT;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('reputation', 370, 48);

  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 18px ' + FONT;
  ctx.fillText(`Net worth $${Math.floor(netWorthOf(state)).toLocaleString('en-US')}`, 500, 28);
  ctx.font = '13px ' + FONT;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText(`goal $${WIN_NET_WORTH.toLocaleString('en-US')} by Day ${MAX_DAY}`, 500, 48);
  // Goal progress bar: net worth vs the $15,000 win line.
  ctx.fillStyle = '#3d3457';
  roundRect(ctx, 500, 54, 170, 6, 3);
  ctx.fill();
  ctx.fillStyle = PALETTE.gold;
  const goalFrac = Math.min(1, netWorthOf(state) / WIN_NET_WORTH);
  if (goalFrac > 0) {
    roundRect(ctx, 500, 54, 170 * goalFrac, 6, 3);
    ctx.fill();
  }

  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 18px ' + FONT;
  ctx.fillText(`👥 ${state.customers.length} on the street`, 700, 28);
  ctx.font = '13px ' + FONT;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText(`served today: ${state.today.served}`, 700, 48);

  // Speed controls and staff button, right side.
  button(ctx, ui, 'speed:0', 930, 14, 44, 36, '⏸', { active: state.speed === 0 });
  button(ctx, ui, 'speed:1', 980, 14, 44, 36, '1×', { active: state.speed === 1 });
  button(ctx, ui, 'speed:2', 1030, 14, 44, 36, '2×', { active: state.speed === 2 });
  button(ctx, ui, 'staff', 1086, 14, 96, 36, '👥 Staff', { active: ui.showStaff });
  button(ctx, ui, 'help', 1194, 14, 70, 36, '? Help');

  // Event banner.
  if (state.event && state.dayTime < 9) {
    const e = state.event;
    ctx.fillStyle = 'rgba(23,16,42,0.92)';
    const bw = 640;
    roundRect(ctx, (W - bw) / 2, 74, bw, 44, 10);
    ctx.fill();
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 16px ' + FONT;
    ctx.textAlign = 'center';
    ctx.fillText(`${e.emoji} ${e.name} — ${e.text}`, W / 2, 102);
  }
}

function netWorthOf(state) {
  let worth = state.money;
  for (const plot of state.plots) {
    if (plot.building) worth += sellValue(buildingById(plot.building.type), plot.building.level);
  }
  return worth;
}

function drawLog(ctx, state) {
  ctx.textAlign = 'left';
  ctx.font = '13px ' + FONT;
  let y = H - 14;
  for (let i = state.log.length - 1; i >= 0; i -= 1) {
    ctx.fillStyle = i === state.log.length - 1 ? PALETTE.text : PALETTE.muted;
    ctx.fillText(state.log[i], 16, y);
    y -= 18;
  }
}

function drawBuildMenu(ctx, state, ui) {
  const plotIndex = ui.buildPlot;
  const plot = state.plots[plotIndex];
  panel(ctx, 340, 110, 600, 500, `Build on Plot ${plotIndex + 1}`);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '14px ' + FONT;
  ctx.textAlign = 'left';
  ctx.fillText('Pick a stall. Customers pay per visit — higher tiers earn more.', 364, 172);
  let y = 190;
  for (const def of BUILDINGS) {
    const afford = state.money >= def.cost;
    ctx.fillStyle = afford ? '#332c4a' : '#2a2338';
    roundRect(ctx, 364, y, 552, 76, 10);
    ctx.fill();
    ctx.strokeStyle = afford ? def.color : '#4a4260';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.font = '34px ' + FONT;
    ctx.textAlign = 'left';
    ctx.fillText(def.emoji, 380, y + 52);
    ctx.fillStyle = afford ? PALETTE.text : PALETTE.muted;
    ctx.font = 'bold 17px ' + FONT;
    ctx.fillText(`${def.name}  ${def.cn}`, 432, y + 26);
    ctx.font = '13px ' + FONT;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(def.blurb, 432, y + 48);
    ctx.fillStyle = afford ? PALETTE.gold : PALETTE.red;
    ctx.font = 'bold 17px ' + FONT;
    ctx.textAlign = 'right';
    ctx.fillText(afford ? `$${def.cost}` : `$${def.cost} — too dear`, 900, y + 26);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '13px ' + FONT;
    ctx.fillText(`$${def.income}/customer · seats ${def.capacity} · upkeep $${def.upkeep}/day`, 900, y + 48);
    ctx.textAlign = 'left';
    if (afford) ui.buttons.push({ id: `build:${def.id}`, x: 364, y, w: 552, h: 76 });
    y += 88;
  }
  button(ctx, ui, 'close-panel', 880, 560, 36, 36, '✕', { fontSize: 18 });
}

function drawBuildingPanel(ctx, state, ui) {
  const plot = state.plots[ui.selectedPlot];
  if (!plot || !plot.building) return;
  const def = buildingById(plot.building.type);
  const b = plot.building;
  panel(ctx, 380, 130, 520, 440, `${def.emoji} ${def.name}  ${def.cn}`);
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '14px ' + FONT;
  ctx.fillText(def.blurb, 404, 188);
  const rows = [
    ['Level', `Lv${b.level}  ${'★'.repeat(b.level)}${'☆'.repeat(3 - b.level)}`],
    ['Income per customer', `$${incomeAt(def, b.level)}`],
    ['Seats (queue capacity)', `${capacityAt(def, b.level)}`],
    ['Upkeep', `$${def.upkeep} / day`],
    ['Served today', `${b.servedToday} customers`],
    ['Earned today', `$${b.earnedToday}`],
    ['Customers waiting', `${b.queue.length}`],
  ];
  let y = 224;
  ctx.font = '16px ' + FONT;
  for (const [label, value] of rows) {
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(label, 404, y);
    ctx.fillStyle = PALETTE.text;
    ctx.textAlign = 'right';
    ctx.fillText(value, 876, y);
    ctx.textAlign = 'left';
    y += 30;
  }
  if (b.level < 3) {
    const cost = upgradeCost(def, b.level);
    const afford = state.money >= cost;
    button(ctx, ui, 'upgrade', 404, 460, 240, 44,
      `⬆ Upgrade to Lv${b.level + 1} — $${cost}`,
      { color: afford ? '#2f6b3a' : '#3d3457' });
  } else {
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 16px ' + FONT;
    ctx.fillText('★ Max level reached ★', 404, 488);
  }
  button(ctx, ui, 'sell', 660, 460, 216, 44,
    `Sell for $${sellValue(def, b.level)}`, { color: '#6b2f2f' });
  button(ctx, ui, 'close-panel', 860, 140, 36, 36, '✕', { fontSize: 18 });
}

function drawStaffPanel(ctx, state, ui) {
  panel(ctx, 880, 80, 380, 480, '👥 Staff');
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '13px ' + FONT;
  ctx.textAlign = 'left';
  ctx.fillText('Wages are charged at the end of every day.', 904, 142);
  let y = 162;
  for (const def of STAFF) {
    const count = state.staff[def.id];
    ctx.fillStyle = '#332c4a';
    roundRect(ctx, 904, y, 332, 92, 10);
    ctx.fill();
    ctx.font = '26px ' + FONT;
    ctx.fillText(def.emoji, 918, y + 56);
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 16px ' + FONT;
    ctx.fillText(`${def.name} × ${count}`, 972, y + 28);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '13px ' + FONT;
    ctx.fillText(def.effect, 972, y + 50);
    ctx.fillStyle = PALETTE.gold;
    ctx.fillText(`$${def.wage}/day each`, 972, y + 72);
    button(ctx, ui, `hire:${def.id}`, 1120, y + 14, 52, 30, 'Hire', { color: '#2f6b3a' });
    if (count > 0) button(ctx, ui, `fire:${def.id}`, 1120, y + 50, 52, 30, 'Fire', { color: '#6b2f2f' });
    y += 106;
  }
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 16px ' + FONT;
  ctx.fillText(`Daily wages total: $${state.staff.cook * 40 + state.staff.cashier * 30 + state.staff.cleaner * 25}`, 904, y + 8);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '13px ' + FONT;
  ctx.fillText('Cooks speed up service. Cashiers add', 904, y + 32);
  ctx.fillText('10% income each. Cleaners lift reputation', 904, y + 52);
  ctx.fillText('and keep the health inspector happy.', 904, y + 72);
  button(ctx, ui, 'close-panel', 1220, 90, 36, 36, '✕', { fontSize: 18 });
}

function drawHelpPanel(ctx, ui) {
  panel(ctx, 340, 120, 600, 480, 'How to play');
  const lines = [
    '🏮 You run a night-market street. Build stalls, serve',
    '   customers, and grow your net worth to $15,000 by Day 30.',
    '',
    '🖱 Click an empty plot to build a stall.',
    '🖱 Click a stall to upgrade it, sell it, or see its stats.',
    '👥 Hire staff from the Staff button — they cost wages',
    '   every day but make the street run better.',
    '⭐ Happy customers raise your reputation; long queues',
    '   and angry customers lower it. Reputation brings traffic.',
    '🎲 A random event rolls every night: festivals, rain,',
    '   food critics and health inspectors.',
    '💰 At the end of each day you pay wages and upkeep,',
    '   then see the profit screen.',
    '',
    '⌨ Keys: 1 = normal speed · 2 = fast · Space = pause',
    '   Esc = close a panel.',
  ];
  ctx.fillStyle = PALETTE.text;
  ctx.font = '16px ' + FONT;
  ctx.textAlign = 'left';
  let y = 190;
  for (const line of lines) {
    ctx.fillText(line, 370, y);
    y += 26;
  }
  button(ctx, ui, 'close-panel', 880, 130, 36, 36, '✕', { fontSize: 18 });
}

function moneyRow(ctx, label, value, y, bold) {
  ctx.font = (bold ? 'bold ' : '') + '18px ' + FONT;
  ctx.fillStyle = PALETTE.muted;
  ctx.textAlign = 'left';
  ctx.fillText(label, 400, y);
  ctx.fillStyle = value < 0 ? PALETTE.red : PALETTE.text;
  ctx.textAlign = 'right';
  ctx.fillText((value < 0 ? '−$' : '$') + Math.abs(Math.floor(value)).toLocaleString('en-US'), 880, y);
  ctx.textAlign = 'left';
}

function drawProfitModal(ctx, state, ui) {
  const s = state.summary;
  if (!s) return;
  panel(ctx, 360, 100, 560, 520, `📊 Day ${s.day} — End-of-Day Ledger`);
  let y = 180;
  moneyRow(ctx, 'Customer income', s.income, y);
  y += 36;
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '18px ' + FONT;
  ctx.textAlign = 'left';
  ctx.fillText(`Customers served: ${s.served}  ·  walked away: ${s.lost}`, 400, y);
  y += 36;
  moneyRow(ctx, 'Staff wages', -s.wages, y);
  y += 36;
  moneyRow(ctx, 'Stall upkeep', -s.upkeep, y);
  y += 36;
  ctx.fillStyle = PALETTE.panelEdge;
  ctx.fillRect(400, y - 12, 480, 1);
  moneyRow(ctx, 'Net profit', s.net, y, true);
  y += 44;
  moneyRow(ctx, 'Cash now', s.money, y, true);
  y += 36;
  moneyRow(ctx, 'Net worth', s.netWorth, y, true);
  y += 36;
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '16px ' + FONT;
  ctx.fillText(`Reputation: ${s.reputation} / 100`, 400, y);
  y += 30;
  ctx.fillStyle = s.netWorth >= WIN_NET_WORTH ? PALETTE.green : PALETTE.muted;
  ctx.font = 'bold 16px ' + FONT;
  ctx.fillText(`Goal: $${WIN_NET_WORTH.toLocaleString('en-US')} net worth by Day ${MAX_DAY}`, 400, y);
  const label = state.over ? 'See the result →' : `Start Day ${s.day + 1} →`;
  button(ctx, ui, 'continue', 520, 540, 240, 48, label, { color: '#2f6b3a', fontSize: 18 });
}

function drawToast(ctx, state) {
  const toast = state.toast;
  if (!toast) return;
  ctx.globalAlpha = Math.max(0, Math.min(1, toast.life));
  ctx.fillStyle = 'rgba(23,16,42,0.92)';
  const bw = 620;
  roundRect(ctx, (W - bw) / 2, 74, bw, 46, 10);
  ctx.fill();
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 16px ' + FONT;
  ctx.textAlign = 'center';
  ctx.fillText(`${toast.title}  ${toast.text}`, W / 2, 103);
  ctx.globalAlpha = 1;
}

function drawTutorial(ctx, ui) {
  panel(ctx, 340, 150, 600, 400, '🏮 First night on the street!');
  // Swallow clicks on the panel itself (the button below stays clickable).
  ui.buttons.push({ id: 'tutorial-block', x: 340, y: 150, w: 600, h: 400 });
  const steps = [
    ['1', 'Click a glowing empty plot, then pick a stall to build.'],
    ['2', 'Customers stroll in, queue up, and pay per visit —'],
    ['   ', 'watch the gold coins and the +$ floats.'],
    ['3', 'Click a stall to upgrade it, hire staff, mind the queue:'],
    ['   ', 'angry customers walk away and hurt your reputation.'],
    ['', ''],
    ['🎯', 'Goal: net worth $15,000 by Day 30. The gold bar in the'],
    ['   ', 'top bar tracks it — it fills as your street grows.'],
  ];
  ctx.fillStyle = PALETTE.text;
  ctx.font = '16px ' + FONT;
  ctx.textAlign = 'left';
  let y = 224;
  for (const [num, line] of steps) {
    ctx.fillStyle = num === '🎯' ? PALETTE.gold : PALETTE.text;
    if (num) ctx.fillText(num, 370, y);
    ctx.fillStyle = PALETTE.text;
    ctx.fillText(line, 404, y);
    y += 28;
  }
  button(ctx, ui, 'tutorial-ok', 490, 470, 300, 50, '▶ Got it — start building', { color: '#2f6b3a', fontSize: 18 });
}

function drawTitle(ctx, ui, t) {
  ctx.fillStyle = PALETTE.skyTop;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#f5efe0';
  for (let i = 0; i < 60; i += 1) {
    const sx = (i * 211) % W;
    const sy = (i * 97) % 300 + 10;
    ctx.globalAlpha = 0.3 + ((i * 5) % 10) / 16;
    ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.globalAlpha = 1;
  for (let i = 0; i < 9; i += 1) {
    drawLantern(ctx, 80 + i * 140, 90 + Math.sin(i * 1.3) * 18, 1.4, t * 0.8 + i);
  }
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 64px ' + FONT;
  ctx.fillText('🏮 LANTERN STREET 🏮', W / 2, 250);
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 72px ' + FONT;
  ctx.fillText('TYCOON', W / 2, 330);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '22px ' + FONT;
  ctx.fillText('Build a night market. Serve the crowd. Get rich by Day 30.', W / 2, 380);
  ctx.font = '17px ' + FONT;
  ctx.fillStyle = PALETTE.text;
  ctx.fillText('Goal: grow your net worth to $15,000 before the street closes on Day 30.', W / 2, 420);
  ctx.fillText('Click empty plots to build · Click stalls to upgrade · Hire staff · Mind the queue', W / 2, 452);
  button(ctx, ui, 'start', W / 2 - 140, 500, 280, 60, '▶  Start Night 1', { color: '#2f6b3a', fontSize: 22 });
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '14px ' + FONT;
  ctx.fillText('Keys: 1 normal · 2 fast · Space pause · Esc close panel', W / 2, 600);
  ctx.fillText('An original game — vanilla JS + Canvas, no libraries, no network.', W / 2, 626);
  // A quiet street silhouette along the bottom edge.
  ctx.fillStyle = PALETTE.skyline;
  const base = [
    [0, 648, 120, 72], [120, 668, 90, 52], [210, 640, 130, 80], [340, 664, 100, 56],
    [440, 644, 110, 76], [550, 668, 130, 52], [680, 640, 100, 80], [780, 664, 120, 56],
    [900, 646, 110, 74], [1010, 668, 130, 52], [1140, 642, 140, 78],
  ];
  for (const [bx, by, bw, bh] of base) ctx.fillRect(bx, by, bw, bh);
  ctx.fillStyle = PALETTE.windowLit;
  for (let i = 0; i < 30; i += 1) {
    const wx = (i * 197 + 23) % 1240 + 6;
    const wy = 652 + ((i * 29) % 3) * 10;
    ctx.globalAlpha = 0.45 + ((i * 13) % 10) / 20;
    ctx.fillRect(wx, wy, 4, 6);
  }
  ctx.globalAlpha = 1;
}

function drawEndScreen(ctx, state, ui) {
  ctx.fillStyle = 'rgba(10, 6, 24, 0.72)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  if (state.over === 'win') {
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 56px ' + FONT;
    ctx.fillText('🏆 STREET LEGEND! 🏆', W / 2, 260);
    ctx.fillStyle = PALETTE.text;
    ctx.font = '22px ' + FONT;
    ctx.fillText(`Your net worth hit $${Math.floor(state.summary ? state.summary.netWorth : 0).toLocaleString('en-US')} on Day ${state.day}.`, W / 2, 320);
    ctx.fillText('The lanterns stay lit, and the street is yours.', W / 2, 356);
  } else {
    ctx.fillStyle = PALETTE.red;
    ctx.font = 'bold 56px ' + FONT;
    ctx.fillText('🌙 THE STREET CLOSES…', W / 2, 260);
    ctx.fillStyle = PALETTE.text;
    ctx.font = '22px ' + FONT;
    if (state.overReason === 'bankrupt') {
      ctx.fillText('Bankrupt! The stalls are dark and the creditors have come.', W / 2, 320);
    } else {
      ctx.fillText(`Day ${MAX_DAY} is over and your net worth never reached $${WIN_NET_WORTH.toLocaleString('en-US')}.`, W / 2, 320);
    }
    ctx.fillText(`Final net worth: $${Math.floor(state.summary ? state.summary.netWorth : 0).toLocaleString('en-US')} · Day ${state.day}.`, W / 2, 356);
  }
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '17px ' + FONT;
  ctx.fillText('Press R or click below to run the street again.', W / 2, 400);
  button(ctx, ui, 'restart', W / 2 - 120, 440, 240, 52, '↻  Play again', { color: '#2f6b3a', fontSize: 19 });
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = W * dpr;
  canvas.height = H * dpr;

  function draw(state, screen, ui, t) {
    ui.buttons.length = 0;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    if (screen === SCREEN_TITLE) {
      drawTitle(ctx, ui, t);
      return;
    }
    drawStreet(ctx, state, t);
    for (const customer of state.customers) drawCustomer(ctx, customer, t);
    drawParticles(ctx, state);
    drawFloats(ctx, state);
    drawHud(ctx, state, ui);
    drawToast(ctx, state);
    drawLog(ctx, state);
    // Clickable plots: register after the HUD so a plot never covers a button.
    for (let i = 0; i < state.plots.length; i += 1) {
      const p = state.plots[i];
      ui.buttons.push({ id: `plot:${i}`, x: p.x, y: p.y, w: p.w, h: p.h });
    }
    if (ui.buildPlot >= 0) drawBuildMenu(ctx, state, ui);
    if (ui.selectedPlot >= 0) drawBuildingPanel(ctx, state, ui);
    if (ui.showStaff) drawStaffPanel(ctx, state, ui);
    if (ui.showHelp) drawHelpPanel(ctx, ui);
    if (screen === SCREEN_PLAY && ui.tutorial && state.day === 1 && !state.over) drawTutorial(ctx, ui);
    if (screen === SCREEN_PROFIT) drawProfitModal(ctx, state, ui);
    if (screen === SCREEN_WIN || screen === SCREEN_LOSE) drawEndScreen(ctx, state, ui);
  }

  return { draw };
}
