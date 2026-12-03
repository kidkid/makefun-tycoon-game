// Lantern Street Tycoon — the rules and state, with no drawing and no browser in it:
// plots and stalls, customers walking and queueing, staff, wages, random events,
// the day cycle and the win/lose checks. step() advances one fixed step and the
// caller reads state to draw it. Nothing here touches localStorage: a run lives
// in memory only.

import {
  BUILDINGS, DAY_SECONDS, EVENTS, FAME, FIELD, MAX_CUSTOMERS, MAX_DAY, START_MONEY,
  START_REPUTATION, WIN_NET_WORTH, buildingById, capacityAt, incomeAt,
  sellValue, serveSeconds, upgradeCost,
} from './config.js';
import { intBetween, pickWeighted } from './random.js';

export const EVENT_DAY_END = 1;
export const EVENT_WIN = 2;
export const EVENT_LOSE = 4;
export const EVENT_PAID = 8;

/** Where the eight plots sit: two rows of four, a road running between them. */
export function plotRects() {
  const rects = [];
  const w = 230, h = 140;
  for (let row = 0; row < 2; row += 1) {
    for (let col = 0; col < 4; col += 1) {
      rects.push({
        x: 40 + col * 300, y: row === 0 ? 150 : 470, w, h,
        row, col,
        // Where a customer stands while being served, at the road-facing edge.
        serveX: 40 + col * 300 + w / 2,
        serveY: row === 0 ? 322 : 448,
      });
    }
  }
  return rects;
}

const PLOTS = plotRects();
const ROAD_Y = 385;
const CUSTOMER_COLORS = ['#ff8a80', '#ffd54f', '#81d4fa', '#a5d6a7', '#ce93d8', '#ffcc80', '#90caf9', '#f48fb1'];

function emptyPlot(rect) {
  return { ...rect, building: null };
}

export function createWorld(random) {
  const state = {
    money: START_MONEY,
    day: 1,
    dayTime: 0,
    speed: 1,
    reputation: START_REPUTATION,
    plots: PLOTS.map(emptyPlot),
    customers: [],
    staff: { cook: 0, cashier: 0, cleaner: 0 },
    event: null,
    log: [],
    floats: [],
    particles: [],
    toast: null, // { title, text, life } — a fame-milestone banner, cosmetic only.
    fame: 0, // how many FAME milestones have been announced
    today: { income: 0, wages: 0, upkeep: 0, served: 0, lost: 0 },
    summary: null,
    over: null, // 'win' | 'lose' | null
    overReason: '',
    spawnTimer: 2,
    elapsed: 0,
  };

  function logLine(text) {
    state.log.push(text);
    if (state.log.length > 5) state.log.shift();
  }

  function addFloat(x, y, text, color) {
    state.floats.push({ x, y, text, color, life: 1.4 });
  }

  /** A burst of gold coins when a customer pays — pure feedback, no economy.
   *  Uses Math.random, never the seeded gameplay stream, so the simulation's
   *  random sequence (and every verified win trajectory) stays identical. */
  function addCoins(x, y) {
    for (let i = 0; i < 7; i += 1) {
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.8;
      const speed = 70 + Math.random() * 90;
      state.particles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0.55 + Math.random() * 0.3,
        maxLife: 0.85,
        size: 2.5 + Math.random() * 2.5,
      });
    }
  }

  /** Announce the next fame milestone when net worth crosses it. Cosmetic only. */
  function checkFame() {
    if (state.fame >= FAME.length) return;
    if (netWorth() >= FAME[state.fame].worth) {
      const milestone = FAME[state.fame];
      state.fame += 1;
      state.toast = { title: milestone.title, text: milestone.text, life: 4 };
      logLine(`${milestone.title} ${milestone.text}`);
    }
  }

  function totalAppeal() {
    let appeal = 0;
    for (const plot of state.plots) if (plot.building) appeal += buildingById(plot.building.type).appeal;
    return appeal;
  }

  function totalUpkeep() {
    let upkeep = 0;
    for (const plot of state.plots) if (plot.building) upkeep += buildingById(plot.building.type).upkeep;
    return upkeep;
  }

  function totalWages() {
    return state.staff.cook * 40 + state.staff.cashier * 30 + state.staff.cleaner * 25;
  }

  function netWorth() {
    let worth = state.money;
    for (const plot of state.plots) {
      if (plot.building) worth += sellValue(buildingById(plot.building.type), plot.building.level);
    }
    return worth;
  }

  function reset() {
    state.money = START_MONEY;
    state.day = 1;
    state.dayTime = 0;
    state.speed = 1;
    state.reputation = START_REPUTATION;
    state.plots = PLOTS.map(emptyPlot);
    state.customers = [];
    state.staff = { cook: 0, cashier: 0, cleaner: 0 };
    state.event = null;
    state.log = [];
    state.floats = [];
    state.particles = [];
    state.toast = null;
    state.fame = 0;
    state.today = { income: 0, wages: 0, upkeep: 0, served: 0, lost: 0 };
    state.summary = null;
    state.over = null;
    state.overReason = '';
    state.spawnTimer = 2;
    state.elapsed = 0;
    logLine('Welcome to Lantern Street! Build your first stall.');
  }

  function buildPlot(index, typeId) {
    const plot = state.plots[index];
    const def = buildingById(typeId);
    if (!plot || plot.building || !def) return false;
    if (state.money < def.cost) return false;
    state.money -= def.cost;
    plot.building = {
      type: typeId, level: 1, servedToday: 0, earnedToday: 0,
      serveTimer: 0, queue: [],
    };
    logLine(`Built a ${def.name} for $${def.cost}.`);
    return true;
  }

  function upgradePlot(index) {
    const plot = state.plots[index];
    if (!plot || !plot.building) return false;
    const def = buildingById(plot.building.type);
    if (plot.building.level >= 3) return false;
    const cost = upgradeCost(def, plot.building.level);
    if (state.money < cost) return false;
    state.money -= cost;
    plot.building.level += 1;
    logLine(`${def.name} upgraded to Lv${plot.building.level} for $${cost}.`);
    return true;
  }

  function sellPlot(index) {
    const plot = state.plots[index];
    if (!plot || !plot.building) return false;
    const def = buildingById(plot.building.type);
    const value = sellValue(def, plot.building.level);
    // Anybody queueing there walks away, annoyed.
    for (const customer of plot.building.queue) {
      customer.state = 'leave';
      customer.mood = 'angry';
    }
    plot.building = null;
    state.money += value;
    logLine(`Sold a ${def.name} for $${value}.`);
    return true;
  }

  function hireStaff(id) {
    if (state.staff[id] === undefined) return false;
    state.staff[id] += 1;
    return true;
  }

  function fireStaff(id) {
    if (state.staff[id] === undefined || state.staff[id] <= 0) return false;
    state.staff[id] -= 1;
    return true;
  }

  /** Roll tonight's event and apply the ones that hit at once. */
  function rollEvent() {
    if (state.day < 2) {
      state.event = null;
      return;
    }
    const event = pickWeighted(random, EVENTS);
    state.event = event;
    logLine(`${event.emoji} ${event.name}: ${event.text}`);
    if (event.critic) {
      if (state.reputation >= 60) {
        state.money += 200;
        state.reputation = Math.min(100, state.reputation + 5);
        logLine('⭐ The critic loved the street! +$200, +5 reputation.');
      } else {
        state.reputation = Math.max(0, state.reputation - 3);
        logLine('⭐ The critic was unimpressed… −3 reputation.');
      }
    }
    if (event.inspector) {
      if (state.staff.cleaner === 0) {
        state.money -= 100;
        state.reputation = Math.max(0, state.reputation - 2);
        logLine('🔍 Inspector fined you $100 for a dirty street. Hire a Cleaner!');
      } else {
        logLine('🔍 Inspector found the street spotless. No fine.');
      }
    }
  }

  function trafficMultiplier() {
    const repFactor = 0.55 + state.reputation / 100;
    const appealFactor = 1 + totalAppeal() * 0.12;
    const eventFactor = state.event ? state.event.traffic : 1;
    return repFactor * appealFactor * eventFactor;
  }

  function spawnCustomer() {
    if (state.customers.length >= MAX_CUSTOMERS) return;
    const fromLeft = random() < 0.5;
    const customer = {
      x: fromLeft ? -20 : FIELD.width + 20,
      y: ROAD_Y + intBetween(random, -14, 14),
      dir: fromLeft ? 1 : -1,
      speed: 55 + random() * 45,
      state: 'walk',
      plotIndex: -1,
      patience: 18 + random() * 10,
      mood: 'neutral',
      color: CUSTOMER_COLORS[intBetween(random, 0, CUSTOMER_COLORS.length - 1)],
      bob: random() * Math.PI * 2,
      targetX: 0,
    };
    // Pick a stall with a free queue slot, weighted by appeal.
    const options = [];
    state.plots.forEach((plot, index) => {
      if (!plot.building) return;
      const def = buildingById(plot.building.type);
      if (plot.building.queue.length < capacityAt(def, plot.building.level)) {
        options.push({ plot, index, weight: def.appeal });
      }
    });
    if (options.length > 0 && random() < 0.85) {
      const pick = pickWeighted(random, options);
      customer.plotIndex = pick.index;
      customer.targetX = pick.plot.serveX;
      customer.state = 'toStall';
      pick.plot.building.queue.push(customer);
    } else {
      // A window-shopper: strolls the whole street and leaves.
      customer.targetX = fromLeft ? FIELD.width + 30 : -30;
    }
    state.customers.push(customer);
  }

  function serveTimeFor(plot) {
    const def = buildingById(plot.building.type);
    return serveSeconds(plot.building.level, state.staff.cook);
  }

  function payCustomer(plot, customer) {
    const def = buildingById(plot.building.type);
    const amount = Math.round(incomeAt(def, plot.building.level) * (1 + 0.1 * state.staff.cashier));
    state.money += amount;
    state.today.income += amount;
    state.today.served += 1;
    plot.building.servedToday += 1;
    plot.building.earnedToday += amount;
    const repGain = 0.15 * (1 + (state.staff.cleaner > 0 ? 0.5 : 0));
    state.reputation = Math.min(100, state.reputation + repGain);
    addFloat(plot.serveX, plot.serveY - 30, `+$${amount}`, '#7ed957');
    addCoins(plot.serveX, plot.serveY - 12);
    checkFame();
    customer.state = 'leave';
    customer.mood = 'happy';
    customer.targetX = customer.x < FIELD.width / 2 ? -30 : FIELD.width + 30;
    customer.dir = customer.targetX < customer.x ? -1 : 1;
  }

  function stepCustomers(dt) {
    for (const customer of state.customers) {
      customer.bob += dt * 8;
      if (customer.state === 'walk' || customer.state === 'leave' || customer.state === 'toStall') {
        const dx = customer.targetX - customer.x;
        const stepLen = customer.speed * dt;
        if (Math.abs(dx) <= stepLen) {
          customer.x = customer.targetX;
          if (customer.state === 'toStall') {
            customer.state = 'queue';
          } else {
            customer.state = 'gone';
          }
        } else {
          customer.x += Math.sign(dx) * stepLen;
        }
      } else if (customer.state === 'queue') {
        const plot = state.plots[customer.plotIndex];
        if (!plot || !plot.building) {
          customer.state = 'leave';
          customer.targetX = customer.x < FIELD.width / 2 ? -30 : FIELD.width + 30;
          continue;
        }
        // Stand in line: front of the queue at the stall, the rest stacked behind.
        const queueIndex = plot.building.queue.indexOf(customer);
        const back = plot.row === 0 ? 1 : -1;
        const qx = plot.serveX;
        const qy = plot.serveY + back * 26 * queueIndex;
        customer.x += (qx - customer.x) * Math.min(1, dt * 6);
        customer.y += (qy - customer.y) * Math.min(1, dt * 6);
        if (queueIndex > 0) {
          customer.patience -= dt;
          if (customer.patience <= 0) {
            plot.building.queue.splice(queueIndex, 1);
            state.today.lost += 1;
            state.reputation = Math.max(0, state.reputation - 0.4);
            customer.state = 'leave';
            customer.mood = 'angry';
            customer.targetX = customer.x < FIELD.width / 2 ? -30 : FIELD.width + 30;
            logLine('😠 A customer stormed off — the queue was too long!');
          }
        }
      }
    }
    // Serve the front of every queue.
    for (const plot of state.plots) {
      if (!plot.building || plot.building.queue.length === 0) continue;
      const front = plot.building.queue[0];
      if (front.state !== 'queue' && front.state !== 'serving') continue;
      front.state = 'serving';
      plot.building.serveTimer += dt;
      if (plot.building.serveTimer >= serveTimeFor(plot)) {
        plot.building.serveTimer = 0;
        plot.building.queue.shift();
        payCustomer(plot, front);
      }
    }
    state.customers = state.customers.filter((c) => c.state !== 'gone');
  }

  function endDay() {
    const wages = totalWages();
    const upkeep = totalUpkeep();
    state.today.wages = wages;
    state.today.upkeep = upkeep;
    state.money -= wages + upkeep;
    const net = state.today.income - wages - upkeep;
    // Reputation drifts gently back toward 50 overnight.
    state.reputation += (50 - state.reputation) * 0.05;
    state.reputation = Math.max(0, Math.min(100, state.reputation));
    state.summary = {
      day: state.day,
      income: state.today.income,
      wages,
      upkeep,
      net,
      served: state.today.served,
      lost: state.today.lost,
      reputation: Math.round(state.reputation),
      money: state.money,
      netWorth: netWorth(),
    };
    state.customers = [];
    state.floats = [];
    logLine(`Day ${state.day} closed: net ${net >= 0 ? '+' : ''}$${net}.`);
    return EVENT_DAY_END;
  }

  function startNextDay() {
    state.day += 1;
    state.dayTime = 0;
    state.today = { income: 0, wages: 0, upkeep: 0, served: 0, lost: 0 };
    state.summary = null;
    for (const plot of state.plots) {
      if (plot.building) {
        plot.building.servedToday = 0;
        plot.building.earnedToday = 0;
        plot.building.serveTimer = 0;
        plot.building.queue = [];
      }
    }
    rollEvent();
  }

  /** Advance the simulation by dt seconds. Returns event flags. */
  function step(dt) {
    // Once the day has ended (summary written) the street freezes until the
    // next day starts: without this, every further step would close the day
    // again and charge wages and upkeep over and over.
    if (state.over || state.summary) return 0;
    let events = 0;
    state.elapsed += dt;
    state.dayTime += dt;

    state.spawnTimer -= dt * trafficMultiplier();
    if (state.spawnTimer <= 0) {
      spawnCustomer();
      state.spawnTimer = 1.05;
    }
    stepCustomers(dt);

    for (const float of state.floats) {
      float.life -= dt;
      float.y -= 22 * dt;
    }
    state.floats = state.floats.filter((f) => f.life > 0);

    for (const p of state.particles) {
      p.life -= dt;
      p.vy += 260 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    state.particles = state.particles.filter((p) => p.life > 0);
    if (state.toast) {
      state.toast.life -= dt;
      if (state.toast.life <= 0) state.toast = null;
    }

    if (state.dayTime >= DAY_SECONDS) {
      events |= endDay();
      if (state.money < 0 && netWorth() < 0) {
        state.over = 'lose';
        state.overReason = 'bankrupt';
      } else if (state.day >= MAX_DAY) {
        if (netWorth() >= WIN_NET_WORTH) {
          state.over = 'win';
          state.overReason = 'target';
        } else {
          state.over = 'lose';
          state.overReason = 'deadline';
        }
      } else if (netWorth() >= WIN_NET_WORTH) {
        state.over = 'win';
        state.overReason = 'target';
      }
      if (state.over === 'win') events |= EVENT_WIN;
      if (state.over === 'lose') events |= EVENT_LOSE;
    }
    if (state.money < -200 && !state.over) {
      state.over = 'lose';
      state.overReason = 'bankrupt';
      events |= EVENT_LOSE;
    }
    return events;
  }

  reset();
  return {
    state,
    reset,
    buildPlot,
    upgradePlot,
    sellPlot,
    hireStaff,
    fireStaff,
    rollEvent,
    startNextDay,
    netWorth,
    totalUpkeep,
    totalWages,
    trafficMultiplier,
    serveTimeFor,
    step,
    logLine,
  };
}
