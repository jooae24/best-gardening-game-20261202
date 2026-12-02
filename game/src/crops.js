// Crops: planting, watering, growing, fertilising and harvesting. One plot
// holds one crop; growth only advances at dawn for beds that were watered,
// so water is the day-to-day choice and the season is the long-term one.
import { CROPS, STAGE_COUNT, SCORE_PER_HARVEST, COIN_GOAL } from './config.js';
import { cropById, seasonOf, canTier, hasTool, plotAt } from './state.js';

/** Days a crop still needs in this season (greenhouse removes the out-of-season penalty). */
export function daysToRipe(state, crop) {
  const inSeason = crop.season === seasonOf(state.day);
  const penalty = inSeason || hasTool(state, 'greenhouse') ? 0 : 2;
  return crop.days + penalty;
}

/** Coins a ripe crop sells for: out-of-season harvests pay a quarter less. */
export function sellPrice(state, crop) {
  const inSeason = crop.season === seasonOf(state.day);
  const base = inSeason || hasTool(state, 'greenhouse') ? crop.sell : Math.floor(crop.sell * 0.75);
  return base;
}

export function plantSeed(state, plot, crop) {
  if (!plot || plot.crop || plot.withered) return 'That bed is taken.';
  if (state.coins < crop.cost) return `Need ${crop.cost} coins for ${crop.name} seed.`;
  state.coins -= crop.cost;
  plot.crop = crop.id;
  plot.stage = 0;
  plot.growth = 0;
  plot.watered = false;
  plot.fertilized = false;
  plot.blighted = false;
  return `Planted ${crop.name}.`;
}

export function waterPlot(state, plot) {
  if (!plot || !plot.crop || plot.withered) return 'Nothing to water there.';
  if (plot.watered) return 'Already watered today.';
  if (state.water < 1) return 'Water tank empty — click the pond!';
  state.water -= 1;
  plot.watered = true;
  return 'Watered.';
}

/** A better can splashes the neighbours too: tier 2 waters the row, tier 3 the block. */
export function waterSplash(state, plot) {
  const tier = canTier(state);
  const targets = [plot];
  if (tier >= 2) {
    const left = plotAt(state, plot.col - 1, plot.row);
    const right = plotAt(state, plot.col + 1, plot.row);
    if (left) targets.push(left);
    if (right) targets.push(right);
  }
  if (tier >= 3) {
    const up = plotAt(state, plot.col, plot.row - 1);
    const down = plotAt(state, plot.col, plot.row + 1);
    if (up) targets.push(up);
    if (down) targets.push(down);
  }
  let watered = 0;
  for (const target of targets) {
    if (target.crop && !target.withered && !target.watered && state.water >= 1) {
      state.water -= 1;
      target.watered = true;
      watered += 1;
    }
  }
  return watered;
}

export function fertilizePlot(state, plot) {
  if (!plot || !plot.crop || plot.withered) return 'Nothing to feed there.';
  if (plot.fertilized) return 'Already fed this crop.';
  if (state.coins < 4) return 'Need 4 coins for fertilizer.';
  state.coins -= 4;
  plot.fertilized = true;
  plot.growth += 1;
  return 'Fertilized — grows faster!';
}

export function harvestPlot(state, plot) {
  if (!plot || !plot.crop || plot.withered) return 'Nothing to harvest there.';
  if (plot.stage < STAGE_COUNT - 1) return 'Not ripe yet — wait for the golden glow.';
  const crop = cropById(plot.crop);
  const price = sellPrice(state, crop);
  state.coins += price;
  state.earned += price;
  state.score += price + SCORE_PER_HARVEST;
  state.harvested += 1;
  state.harvestedThisSeason += 1;
  clearPlot(plot);
  return `Harvested ${crop.name} for ${price} coins!`;
}

export function clearPlot(plot) {
  plot.crop = null;
  plot.stage = 0;
  plot.growth = 0;
  plot.watered = false;
  plot.fertilized = false;
  plot.withered = false;
  plot.blighted = false;
}

/** Dawn: every watered bed grows one step (two when fed); dry beds stall. */
export function growAtDawn(state) {
  let grown = 0;
  for (const plot of state.plots) {
    if (!plot.crop || plot.withered) continue;
    if (plot.blighted) {
      plot.growth = Math.max(0, plot.growth - 1);
    } else if (plot.watered) {
      plot.growth += plot.fertilized ? 2 : 1;
      grown += 1;
    }
    plot.watered = false;
    const crop = cropById(plot.crop);
    const need = daysToRipe(state, crop);
    plot.stage = Math.min(STAGE_COUNT - 1, Math.floor((plot.growth / need) * STAGE_COUNT));
    if (plot.stage >= STAGE_COUNT - 1) plot.stage = STAGE_COUNT - 1;
  }
  return grown;
}

export function inSeasonCrops(state) {
  const season = seasonOf(state.day);
  return CROPS.filter((c) => c.season === season);
}

export function selectedCrop(state) {
  const list = inSeasonCrops(state);
  return list[state.selectedSeed % list.length];
}

export function reachedGoal(state) {
  return state.earned >= COIN_GOAL;
}
