// Lantern Street Tycoon — boot and the one loop: input is drained every frame, the
// world advances in fixed 1/60 s steps while the game is playing (several steps in
// a slow frame, none in a fast one), and the renderer paints what is there. The game
// moves between five screens: title, play, profit (the end-of-day ledger), win and
// lose. Panels (build menu, stall panel, staff, help) are UI state, not world state.
//
// ?seed=N fixes the random stream. ?shot=title|street|build|profit (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.

import { STEP } from './config.js';
import { createRandom } from './random.js';
import { EVENT_DAY_END, EVENT_LOSE, EVENT_WIN, createWorld } from './world.js';
import { ACTION_CLICK, ACTION_KEY, createInput } from './input.js';
import {
  SCREEN_LOSE, SCREEN_PLAY, SCREEN_PROFIT, SCREEN_TITLE, SCREEN_WIN, createRenderer,
} from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);

/** Panel state: which overlay is open, if any. */
const ui = {
  buttons: [],
  buildPlot: -1,
  selectedPlot: -1,
  showStaff: false,
  showHelp: false,
  tutorial: true, // first-night coach marks on Day 1, until dismissed
};

function closePanels() {
  ui.buildPlot = -1;
  ui.selectedPlot = -1;
  ui.showStaff = false;
  ui.showHelp = false;
}

function announce(text) {
  status.textContent = text;
}

function runShot(name) {
  const scene = stageShot(name, world, ui);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, ui, world.state.elapsed);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, ui);
  let screen = SCREEN_TITLE;
  let accumulator = 0;
  let last = performance.now();

  function setScreen(next) {
    screen = next;
    if (next === SCREEN_TITLE) announce('Lantern Street Tycoon. Press Enter or click Start.');
    if (next === SCREEN_PLAY) announce(`Day ${world.state.day}. Money $${Math.floor(world.state.money)}.`);
    if (next === SCREEN_PROFIT) announce(`Day ${world.state.summary.day} closed. Net ${world.state.summary.net >= 0 ? '+' : ''}$${world.state.summary.net}.`);
    if (next === SCREEN_WIN) announce('You won! Your street is a legend.');
    if (next === SCREEN_LOSE) announce('The street closes. Game over.');
  }

  function startRun() {
    world.reset();
    closePanels();
    setScreen(SCREEN_PLAY);
  }

  function handleAction(action) {
    if (action.type === ACTION_KEY) {
      const key = action.key;
      if (key === 'enter' && screen === SCREEN_TITLE) { startRun(); return; }
      if ((key === 'r' || key === 'enter') && (screen === SCREEN_WIN || screen === SCREEN_LOSE)) { startRun(); return; }
      if (key === 'escape') { closePanels(); return; }
      if (screen !== SCREEN_PLAY) return;
      if (key === ' ') { world.state.speed = world.state.speed === 0 ? 1 : 0; return; }
      if (key === '1') { world.state.speed = 1; return; }
      if (key === '2') { world.state.speed = 2; return; }
      return;
    }
    if (action.type !== ACTION_CLICK || !action.id) return;
    const id = action.id;

    if (id === 'start' && screen === SCREEN_TITLE) { startRun(); return; }
    if (id === 'restart' && (screen === SCREEN_WIN || screen === SCREEN_LOSE)) { startRun(); return; }
    if (id === 'close-panel') { closePanels(); return; }
    if (id === 'tutorial-ok') { ui.tutorial = false; return; }
    if (id === 'continue' && screen === SCREEN_PROFIT) {
      if (world.state.over) {
        setScreen(world.state.over === 'win' ? SCREEN_WIN : SCREEN_LOSE);
      } else {
        world.startNextDay();
        closePanels();
        setScreen(SCREEN_PLAY);
      }
      return;
    }
    if (screen !== SCREEN_PLAY && screen !== SCREEN_PROFIT) return;

    if (id === 'help') { ui.showHelp = !ui.showHelp; return; }
    if (id === 'staff') { ui.showStaff = !ui.showStaff; ui.buildPlot = -1; ui.selectedPlot = -1; return; }
    if (id.startsWith('speed:')) {
      world.state.speed = Number(id.slice(6));
      return;
    }
    if (id.startsWith('hire:')) { world.hireStaff(id.slice(5)); return; }
    if (id.startsWith('fire:')) { world.fireStaff(id.slice(5)); return; }
    if (id.startsWith('plot:')) {
      const index = Number(id.slice(5));
      const plot = world.state.plots[index];
      if (!plot) return;
      if (plot.building) {
        ui.selectedPlot = index;
        ui.buildPlot = -1;
        ui.showStaff = false;
      } else {
        ui.buildPlot = index;
        ui.selectedPlot = -1;
        ui.showStaff = false;
      }
      return;
    }
    if (id.startsWith('build:')) {
      if (ui.buildPlot >= 0 && world.buildPlot(ui.buildPlot, id.slice(6))) {
        ui.buildPlot = -1;
        ui.tutorial = false; // first stall built — the player gets it
      }
      return;
    }
    if (id === 'upgrade' && ui.selectedPlot >= 0) { world.upgradePlot(ui.selectedPlot); return; }
    if (id === 'sell' && ui.selectedPlot >= 0) {
      world.sellPlot(ui.selectedPlot);
      ui.selectedPlot = -1;
      return;
    }
  }

  function frame(now) {
    const dt = Math.min(MAX_FRAME, (now - last) / 1000);
    last = now;
    for (const action of input.drain()) handleAction(action);

    if (screen === SCREEN_PLAY && world.state.speed > 0) {
      accumulator += dt * world.state.speed;
      while (accumulator >= STEP) {
        accumulator -= STEP;
        const events = world.step(STEP);
        if ((events & EVENT_DAY_END) !== 0) {
          closePanels();
          setScreen(SCREEN_PROFIT);
          accumulator = 0;
          break;
        }
        if ((events & (EVENT_WIN | EVENT_LOSE)) !== 0) {
          // The profit screen comes first; the end screen follows it.
          closePanels();
          setScreen(SCREEN_PROFIT);
          accumulator = 0;
          break;
        }
      }
    }
    renderer.draw(world.state, screen, ui, world.state.elapsed);
    requestAnimationFrame(frame);
  }

  setScreen(SCREEN_TITLE);
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
