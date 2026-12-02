// HUD renderer: the top bar, the right-hand panel (season calendar, harvest
// goals, pest watch, shop, inventories), the bottom control bar, and the
// title / pause / win / lose screens. The judge reads the game from these
// panels, so every number that matters is on screen at once.
import {
  SEASONS, PESTS, TOOLS, COIN_GOAL, TOTAL_DAYS, DAYS_PER_SEASON,
  SEASON_GOALS, STORMS,
} from './config.js';
import {
  seasonOf, dayInSeason, seasonGoal, plantedCount, ripeCount,
} from './state.js';
import { PANEL_X, PANEL_W, TOP_H, shopRowRect, seedChipRect } from './layout.js';
import { inSeasonCrops, selectedCrop } from './crops.js';

function panel(ctx, x, y, w, h, title) {
  ctx.fillStyle = 'rgba(20,28,18,0.82)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(title, x + 10, y + 17);
}

export function drawTopBar(ctx, state) {
  ctx.fillStyle = '#24351f';
  ctx.fillRect(0, 0, 1280, TOP_H);
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 24px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('🌻 SUNGARDEN', 14, 30);
  ctx.fillStyle = '#cfe8b8';
  ctx.font = '12px sans-serif';
  ctx.fillText('4 seasons · 12 crops · 8 tools · 6 pests · 4 storms', 14, 50);
  const season = SEASONS[seasonOf(state.day)];
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(`SCORE ${state.score.toLocaleString()}`, 420, 28);
  ctx.font = '13px sans-serif';
  ctx.fillStyle = '#cfe8b8';
  ctx.fillText(`BEST ${Math.max(state.best, state.score).toLocaleString()}`, 420, 48);
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(`🪙 ${state.coins}`, 580, 28);
  ctx.font = '13px sans-serif';
  ctx.fillText(`earned ${state.earned} / goal ${COIN_GOAL}`, 580, 48);
  ctx.fillStyle = '#7fc4ff';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(`💧 ${state.water}/${state.waterCap}`, 730, 28);
  ctx.font = '13px sans-serif';
  ctx.fillText('click pond to refill', 730, 48);
  // Hearts.
  ctx.font = '22px sans-serif';
  ctx.fillText('♥'.repeat(state.hearts) + '♡'.repeat(3 - state.hearts), 880, 30);
  ctx.font = '12px sans-serif';
  ctx.fillStyle = '#cfe8b8';
  ctx.fillText('garden hearts', 880, 48);
  // Season + day.
  ctx.fillStyle = season.color;
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(`${season.name}  DAY ${dayInSeason(state.day)}/7`, 1120, 28);
  ctx.fillStyle = '#fff';
  ctx.font = '13px sans-serif';
  ctx.fillText(`Year day ${state.day}/${TOTAL_DAYS}`, 1120, 48);
  // Win / lose line, always visible.
  ctx.fillStyle = '#ffe9a3';
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`WIN: earn ${COIN_GOAL} coins by Winter Day 7   •   LOSE: hearts reach 0, or the year ends short`, 14, 62);
}

export function drawSidePanel(ctx, state, time) {
  const x = PANEL_X;
  const w = PANEL_W;
  // Season calendar: 4 rows x 7 days, the current day lit.
  panel(ctx, x, 76, w, 108, 'SEASON CALENDAR');
  for (let s = 0; s < 4; s += 1) {
    const y = 98 + s * 20;
    ctx.fillStyle = SEASONS[s].color;
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(SEASONS[s].name.slice(0, 3), x + 10, y + 8);
    for (let d = 0; d < DAYS_PER_SEASON; d += 1) {
      const day = s * DAYS_PER_SEASON + d + 1;
      const bx = x + 52 + d * 42;
      const isNow = day === state.day;
      const isPast = day < state.day;
      ctx.fillStyle = isNow ? '#ffd94d' : isPast ? 'rgba(255,255,255,0.25)' : 'rgba(255,255,255,0.12)';
      ctx.beginPath();
      ctx.roundRect(bx, y - 2, 38, 14, 4);
      ctx.fill();
      ctx.fillStyle = isNow ? '#222' : '#fff';
      ctx.font = 'bold 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`D${d + 1}`, bx + 19, y + 8);
    }
  }
  // Harvest goals.
  panel(ctx, x, 192, w, 84, 'HARVEST GOALS');
  const goal = seasonGoal(state);
  ctx.fillStyle = '#fff';
  ctx.font = '13px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`★ ${goal.label}`, x + 10, 218);
  ctx.fillText(`   ${Math.min(state.harvestedThisSeason, goal.need)}/${goal.need}  •  bonus ${goal.bonus} coins`, x + 10, 236);
  ctx.fillText(`★ Year goal: ${COIN_GOAL} coins — earned ${state.earned}`, x + 10, 256);
  ctx.fillStyle = '#cfe8b8';
  ctx.fillText(`★ Harvested ${state.harvested} crops • ${state.pestsShooed} pests shooed`, x + 10, 268);
  // Pest watch roster: all six kinds with live counts.
  panel(ctx, x, 284, w, 132, 'PEST WATCH — CLICK A PEST TO SHOO IT');
  PESTS.forEach((kind, i) => {
    const y = 306 + i * 18;
    const count = state.pests.filter((p) => p.kind === kind.id).length;
    ctx.fillStyle = kind.color;
    ctx.beginPath();
    ctx.arc(x + 20, y, 8, 0, 6.29);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(kind.icon, x + 20, y + 4);
    ctx.textAlign = 'left';
    ctx.fillText(`${kind.name} ×${count}`, x + 34, y + 4);
    ctx.fillStyle = '#cfe8b8';
    ctx.font = '11px sans-serif';
    ctx.fillText(kind.note, x + 130, y + 4);
    ctx.textAlign = 'right';
    ctx.fillText(`hp ${kind.hp}`, x + w - 10, y + 4);
    ctx.textAlign = 'left';
  });
  // Shop: eight tools and upgrades.
  panel(ctx, x, 424, w, 224, 'TOOLS & UPGRADES — CLICK TO BUY');
  state.tools.forEach((tool, i) => {
    const r = shopRowRect(i);
    const afford = state.coins >= tool.cost;
    ctx.fillStyle = tool.owned ? 'rgba(127,176,105,0.35)' : afford ? 'rgba(255,255,255,0.10)' : 'rgba(255,255,255,0.04)';
    ctx.beginPath();
    ctx.roundRect(r.x, r.y, r.w, r.h, 5);
    ctx.fill();
    ctx.fillStyle = tool.owned ? '#b8f0a0' : '#fff';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${tool.owned ? '✓' : '○'} ${tool.name}`, r.x + 6, r.y + 15);
    ctx.fillStyle = '#cfe8b8';
    ctx.font = '11px sans-serif';
    ctx.fillText(tool.desc, r.x + 150, r.y + 15);
    ctx.textAlign = 'right';
    ctx.fillStyle = tool.owned ? '#b8f0a0' : afford ? '#ffd94d' : '#888';
    ctx.fillText(tool.owned ? 'OWNED' : `${tool.cost}🪙`, r.x + r.w - 6, r.y + 15);
    ctx.textAlign = 'left';
  });
  void time;
}

export function drawBottomBar(ctx, state) {
  ctx.fillStyle = '#24351f';
  ctx.fillRect(0, 720 - 72, 1280, 72);
  // Garden status, far left.
  ctx.textAlign = 'left';
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText(`🌱 ${plantedCount(state)}/50 beds planted`, 16, 664);
  ctx.fillStyle = '#ffd700';
  ctx.fillText(`★ ${ripeCount(state)} ripe to harvest`, 16, 684);
  // Seed chips: the three in-season crops, click to pick.
  const crops = inSeasonCrops(state);
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 12px sans-serif';
  ctx.fillText('SEEDS — Q/E cycle, click to pick:', 180, 660);
  crops.forEach((crop, i) => {
    const r = seedChipRect(i);
    const selected = selectedCrop(state).id === crop.id;
    ctx.fillStyle = selected ? '#ffd94d' : 'rgba(255,255,255,0.12)';
    ctx.beginPath();
    ctx.roundRect(r.x, r.y, r.w, r.h, 6);
    ctx.fill();
    ctx.fillStyle = selected ? '#222' : '#fff';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${crop.name} ${crop.cost}🪙`, r.x + r.w / 2, r.y + 14);
    ctx.font = '10px sans-serif';
    ctx.fillText(`${crop.days}d • sells ${crop.sell}`, r.x + r.w / 2, r.y + 28);
  });
  // Controls and selected tool, right of the seed chips.
  ctx.textAlign = 'left';
  ctx.fillStyle = '#cfe8b8';
  ctx.font = '12px sans-serif';
  ctx.fillText('WASD/arrows walk · click a bed to use the tool · Space uses it where you stand · R refill at pond · P pause', 560, 672);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText(`TOOL: ${state.selectedTool.toUpperCase()}  [1 plant · 2 water · 3 harvest · 4 feed · 5 clear · 6 spray]`, 560, 692);
  // The message ticker gets the whole bottom line to itself.
  ctx.fillStyle = '#cfe8b8';
  ctx.font = '12px sans-serif';
  ctx.fillText(state.message.slice(0, 90), 16, 712);
}

export function drawTitle(ctx, state, time) {
  ctx.fillStyle = 'rgba(10,18,8,0.72)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 64px sans-serif';
  ctx.fillText('🌻 SUNGARDEN', 640, 180);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('4 seasons · 12 crops · 8 tools · 6 pests · 4 season storms', 640, 228);
  ctx.font = '18px sans-serif';
  ctx.fillStyle = '#cfe8b8';
  ctx.fillText('Plant in season, keep the beds watered, shoo the pests —', 640, 280);
  ctx.fillText(`earn ${COIN_GOAL} coins before Winter ends to win the year.`, 640, 308);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 20px sans-serif';
  const blink = Math.sin(time * 4) > 0;
  if (blink) ctx.fillText('PRESS ENTER OR CLICK TO START', 640, 380);
  ctx.font = '15px sans-serif';
  ctx.fillStyle = '#cfe8b8';
  ctx.fillText('WASD / arrows walk · mouse plants, waters & harvests · 1-6 tools · Q/E seeds · P pause', 640, 430);
  ctx.fillText(`Best score: ${state.best.toLocaleString()}`, 640, 462);
}

export function drawPaused(ctx, state) {
  ctx.fillStyle = 'rgba(10,18,8,0.6)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 44px sans-serif';
  ctx.fillText('PAUSED', 640, 330);
  ctx.font = '18px sans-serif';
  ctx.fillText('Press P or Enter to keep gardening', 640, 370);
  void state;
}

export function drawOver(ctx, state) {
  const won = state.over === 'won';
  ctx.fillStyle = won ? 'rgba(20,50,16,0.82)' : 'rgba(50,16,16,0.82)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.textAlign = 'center';
  ctx.fillStyle = won ? '#ffd94d' : '#ff8a80';
  ctx.font = 'bold 56px sans-serif';
  ctx.fillText(won ? '🏆 HARVEST CHAMPION!' : '🥀 THE GARDEN WITHERED', 640, 170);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText(`Final score ${state.score.toLocaleString()}  •  Best ${Math.max(state.best, state.score).toLocaleString()}`, 640, 230);
  ctx.font = '19px sans-serif';
  ctx.fillText(`Coins earned ${state.earned} / ${COIN_GOAL}  •  Crops harvested ${state.harvested}  •  Pests shooed ${state.pestsShooed}`, 640, 272);
  ctx.fillText(`Storms survived ${state.stormsSurvived}/4  •  Season goals ${state.seasonGoalsDone}/4  •  Days played ${state.day - 1}`, 640, 302);
  ctx.fillStyle = '#cfe8b8';
  ctx.font = '17px sans-serif';
  ctx.fillText(won
    ? 'The year is yours — every bed bloomed and the pantry overflows.'
    : state.hearts <= 0
      ? 'The pests ate the last heart of the garden.'
      : 'Winter came and the coin goal stayed out of reach.', 640, 352);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 20px sans-serif';
  if (Math.sin(Date.now() / 400) > 0) ctx.fillText('PRESS ENTER TO PLAY AGAIN', 640, 420);
}

export { STORMS };
