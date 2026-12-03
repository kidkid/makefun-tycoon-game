// The screenshot scenes behind ?shot=title|street|build|profit. Each one plays the
// real rules forward from a fresh street with a fixed seed, so the frame is what a
// short session really looks like and the same seed always gives the same frame.

import { DAY_SECONDS, STEP } from './config.js';
import { SCREEN_PLAY, SCREEN_PROFIT, SCREEN_TITLE } from './render.js';

/** Advance the world by `seconds` of simulation, in fixed steps. */
function simulate(world, seconds) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) world.step(STEP);
}

/** A street a few nights in: four stalls built, money in hand, customers about. */
function stageMidGame(world) {
  world.reset();
  world.state.money = 6000;
  world.state.day = 3;
  world.state.reputation = 62;
  world.buildPlot(0, 'noodle');
  world.buildPlot(1, 'boba');
  world.buildPlot(4, 'arcade');
  world.buildPlot(6, 'hotpot');
  world.upgradePlot(0);
  world.upgradePlot(0);
  world.upgradePlot(1);
  world.state.money = 2400;
  simulate(world, 42);
}

/**
 * Set `world` and `ui` to the named scene and return the screen to draw over it.
 * Any other name is the title scene: lanterns and the start button.
 */
export function stageShot(name, world, ui) {
  ui.buildPlot = -1;
  ui.selectedPlot = -1;
  ui.showStaff = false;
  ui.showHelp = false;
  ui.tutorial = false; // never overlay the tutorial on a staged screenshot

  if (name === 'street') {
    stageMidGame(world);
    return { screen: SCREEN_PLAY };
  }

  if (name === 'build') {
    world.reset();
    world.state.money = 6000;
    world.state.day = 3;
    world.state.reputation = 62;
    world.buildPlot(1, 'noodle');
    world.buildPlot(2, 'boba');
    world.buildPlot(4, 'arcade');
    world.buildPlot(5, 'hotpot');
    world.state.money = 2400;
    simulate(world, 30);
    // The build menu is open over the empty top-left plot.
    ui.buildPlot = 0;
    return { screen: SCREEN_PLAY };
  }

  if (name === 'profit') {
    stageMidGame(world);
    // Run the clock to the end of the day so the ledger is real, not faked.
    world.state.dayTime = DAY_SECONDS - 0.05;
    simulate(world, 1);
    return { screen: SCREEN_PROFIT };
  }

  world.reset();
  return { screen: SCREEN_TITLE };
}
