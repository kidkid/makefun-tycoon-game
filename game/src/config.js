// Lantern Street Tycoon — every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Real seconds in one in-game day (a full night of trading on the street). */
export const DAY_SECONDS = 75;

export const START_MONEY = 1200;
export const START_REPUTATION = 50;
export const WIN_NET_WORTH = 15000;
export const MAX_DAY = 30;
export const MAX_CUSTOMERS = 42;

/** The four stalls you can build. income is dollars per served customer. */
export const BUILDINGS = [
  {
    id: 'noodle', name: 'Noodle Cart', cn: '兰州拉面', emoji: '🍜',
    cost: 300, income: 6, capacity: 2, upkeep: 10, appeal: 1,
    color: '#e2574c', roof: '#f6c453',
    blurb: 'Cheap, fast, beloved.',
  },
  {
    id: 'boba', name: 'Boba Stand', cn: '珍珠奶茶', emoji: '🧋',
    cost: 600, income: 9, capacity: 3, upkeep: 20, appeal: 2,
    color: '#c98ad6', roof: '#f7ede2',
    blurb: 'Sweet tea, long queues.',
  },
  {
    id: 'arcade', name: 'Arcade Hall', cn: '街机厅', emoji: '🕹️',
    cost: 1500, income: 18, capacity: 5, upkeep: 45, appeal: 4,
    color: '#4f7de2', roof: '#39d0d8',
    blurb: 'Neon, noise, tokens.',
  },
  {
    id: 'hotpot', name: 'Hotpot House', cn: '老火锅', emoji: '🍲',
    cost: 3000, income: 35, capacity: 6, upkeep: 90, appeal: 6,
    color: '#e08a2e', roof: '#8e2f2f',
    blurb: 'The crown of the street.',
  },
];

export function buildingById(id) {
  return BUILDINGS.find((b) => b.id === id) ?? null;
}

/** Upgrade cost from level L to L+1, and what a level does. */
export function upgradeCost(def, level) {
  return Math.round(def.cost * 0.8 * level);
}
export function incomeAt(def, level) {
  return Math.round(def.income * (1 + 0.5 * (level - 1)));
}
export function capacityAt(def, level) {
  return def.capacity + (level - 1);
}
export function sellValue(def, level) {
  return Math.round(def.cost * (0.5 + 0.15 * (level - 1)));
}

/** Staff you can hire. Wages are charged at the end of every day. */
export const STAFF = [
  { id: 'cook', name: 'Cook', emoji: '👨‍🍳', wage: 40, effect: 'Serves 30% faster each' },
  { id: 'cashier', name: 'Cashier', emoji: '🧾', wage: 30, effect: '+10% income each' },
  { id: 'cleaner', name: 'Cleaner', emoji: '🧹', wage: 25, effect: '+reputation, avoids fines' },
];

export function staffById(id) {
  return STAFF.find((s) => s.id === id) ?? null;
}

/** One random event rolls at the start of every day (from day 2 on). */
export const EVENTS = [
  {
    id: 'festival', name: 'Festival Night', emoji: '🎆',
    text: 'Lantern Festival! Twice the foot traffic tonight.',
    traffic: 2.0, weight: 2,
  },
  {
    id: 'rain', name: 'Rainy Night', emoji: '🌧️',
    text: 'Rain keeps half the crowd home. Fewer customers.',
    traffic: 0.55, weight: 3,
  },
  {
    id: 'critic', name: 'Food Critic Visit', emoji: '⭐',
    text: 'A famous food critic is on the street tonight…',
    traffic: 1.0, weight: 2, critic: true,
  },
  {
    id: 'quiet', name: 'Quiet Night', emoji: '🌙',
    text: 'A slow, ordinary night on the street.',
    traffic: 0.85, weight: 3,
  },
  {
    id: 'inspector', name: 'Health Inspector', emoji: '🔍',
    text: 'The health inspector is doing the rounds tonight.',
    traffic: 1.0, weight: 2, inspector: true,
  },
];

/** Seconds to serve one customer at a stall of this level with this many cooks. */
export function serveSeconds(level, cooks) {
  return 4.5 / (1 + 0.3 * cooks) / (1 + 0.15 * (level - 1));
}

/** Fame milestones: purely cosmetic toasts when net worth crosses a line. No economy effect. */
export const FAME = [
  { worth: 3000, title: '🎉 Street Buzz!', text: 'Word is spreading — $3,000 net worth!' },
  { worth: 7000, title: '🔥 Rising Star!', text: 'The street is buzzing — $7,000 net worth!' },
  { worth: 12000, title: '👑 Almost a Legend!', text: '$12,000 net worth — the $15,000 goal is close!' },
];

export const PALETTE = {
  sky: '#1a1430',
  skyTop: '#241a4d',
  ground: '#2b2340',
  road: '#3a3348',
  roadLine: '#f6c453',
  sidewalk: '#4a4260',
  plotEmpty: '#332c4a',
  plotBorder: '#6b5f8a',
  panel: '#241d38',
  panelEdge: '#6b5f8a',
  text: '#f5efe0',
  muted: '#b3a8cc',
  gold: '#f6c453',
  green: '#7ed957',
  red: '#e2574c',
  blue: '#6ec6ff',
  lantern: '#ff5a4e',
  skyline: '#14102a',
  windowLit: '#ffd97a',
  moon: '#f7e8b0',
  glowWarm: 'rgba(255, 176, 58, 0.20)',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
