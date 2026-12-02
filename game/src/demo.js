// Autopilot: plays the game through the same actions a human uses — plant,
// water, harvest, spray, buy — so the playtest proves the real loop can be
// won and lost. demo=win plays to win; demo=lose stands idle and the year
// ends short of the goal, which is the loss.
import { inSeasonCrops, plantSeed, waterSplash, harvestPlot } from './crops.js';
import { hitPest } from './pests.js';
import { plotAt } from './state.js';

const BUY_ORDER = ['can2', 'hoe', 'fertilizer', 'scarecrow', 'can3', 'sprinkler', 'greenhouse'];

export function autopilot(state, actions) {
  // 1. Harvest everything ripe first — coins are the win condition.
  for (const plot of state.plots) {
    if (plot.crop && plot.stage >= 4 && !plot.withered) harvestPlot(state, plot);
  }
  // 2. Clear withered beds so they can be replanted.
  for (const plot of state.plots) {
    if (plot.withered) actions.clearPlot(plot);
  }
  // 3. Plant the best in-season seed in every empty bed we can afford.
  const crops = inSeasonCrops(state);
  const bestCrop = crops[crops.length - 1];
  for (const plot of state.plots) {
    if (!plot.crop && !plot.withered && state.coins >= bestCrop.cost) {
      plantSeed(state, plot, bestCrop);
    }
  }
  // 4. Water everything dry; refill at the pond when the tank runs low.
  if (state.water < 5) actions.refillWater();
  for (const plot of state.plots) {
    if (plot.crop && !plot.watered && !plot.withered) {
      if (state.water < 1) actions.refillWater();
      waterSplash(state, plot);
    }
  }
  // 5. Shoo every pest on the board.
  for (const pest of [...state.pests]) {
    while (pest.hp > 0) hitPest(state, pest);
  }
  // 6. Spend spare coins on the next tool in the upgrade order.
  for (const id of BUY_ORDER) {
    const tool = state.tools.find((t) => t.id === id);
    if (tool && !tool.owned && state.coins >= tool.cost + 60) {
      actions.buyTool(tool);
      break;
    }
  }
  // 7. Stand near the middle of the garden, can in hand.
  state.player.col = 5;
  state.player.row = 2;
  state.player.px = 5;
  state.player.py = 2;
}

export function idleAutopilot(state) {
  void state;
  // Stands still on purpose: nothing planted, nothing earned, the year ends
  // short of the coin goal and the game is lost.
}

export { plotAt };
