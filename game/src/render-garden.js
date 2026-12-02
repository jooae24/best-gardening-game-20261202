// Garden renderer: the soil beds, every crop at its five growth stages, the
// pests, the gardener with the watering can, the pond and the storm rain.
// Everything here is drawn from the state, never from a hidden mock, so a
// screenshot of a staged state is a real render of the game.
import { SEASONS, CROPS } from './config.js';
import { seasonOf, cropById } from './state.js';
import { GARDEN, plotRect, POND, DAYBAR } from './layout.js';
import { DAY_LENGTH_S } from './config.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawGarden(ctx, state, time) {
  const season = SEASONS[seasonOf(state.day)];
  // Sky-tinted lawn behind the beds.
  ctx.fillStyle = season.sky;
  ctx.fillRect(0, 0, 1280, 720);
  ctx.fillStyle = '#69a84f';
  roundRect(ctx, GARDEN.x - 8, GARDEN.y - 8, GARDEN.w + 16, GARDEN.h + 16, 14);
  ctx.fill();
  // Mown stripes for a tended-garden feel.
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  for (let i = 0; i < 5; i += 1) {
    ctx.fillRect(GARDEN.x - 8, GARDEN.y - 8 + i * ((GARDEN.h + 16) / 5), GARDEN.w + 16, (GARDEN.h + 16) / 10);
  }
  for (const plot of state.plots) drawPlot(ctx, state, plot, time);
  for (const pest of state.pests) drawPest(ctx, pest, time);
  drawPlayer(ctx, state, time);
  drawPond(ctx, state, time);
  drawDayBar(ctx, state);
  if (state.rain > 0) drawRain(ctx, time);
}

function drawPlot(ctx, state, plot, time) {
  const r = plotRect(plot.col, plot.row);
  const season = SEASONS[seasonOf(state.day)];
  ctx.fillStyle = plot.withered ? '#4a3524' : season.soil;
  roundRect(ctx, r.x, r.y, r.w, r.h, 8);
  ctx.fill();
  // Furrows.
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 2;
  for (let i = 1; i <= 2; i += 1) {
    ctx.beginPath();
    ctx.moveTo(r.x + 6, r.y + (r.h / 3) * i);
    ctx.lineTo(r.x + r.w - 6, r.y + (r.h / 3) * i);
    ctx.stroke();
  }
  if (plot.watered) {
    ctx.fillStyle = 'rgba(90,160,255,0.35)';
    roundRect(ctx, r.x + 3, r.y + r.h - 14, r.w - 6, 10, 5);
    ctx.fill();
  }
  if (plot.blighted) {
    ctx.fillStyle = 'rgba(142,68,173,0.45)';
    roundRect(ctx, r.x + 3, r.y + 3, r.w - 6, r.h - 6, 8);
    ctx.fill();
  }
  if (plot.crop) drawCrop(ctx, state, plot, r, time);
  if (plot.withered) {
    ctx.fillStyle = '#d8c9a3';
    ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('✕', r.x + r.w / 2, r.y + r.h / 2 + 7);
  }
}

function drawCrop(ctx, state, plot, r, time) {
  const crop = cropById(plot.crop);
  const cx = r.x + r.w / 2;
  const cy = r.y + r.h / 2;
  const sway = Math.sin(time * 2 + plot.col * 1.3 + plot.row) * 2;
  ctx.textAlign = 'center';
  if (plot.stage === 0) {
    ctx.fillStyle = '#f5e6c8';
    ctx.beginPath();
    ctx.arc(cx - 8, cy + 6, 3, 0, 6.29);
    ctx.arc(cx + 6, cy + 2, 3, 0, 6.29);
    ctx.arc(cx, cy + 10, 3, 0, 6.29);
    ctx.fill();
    return;
  }
  const size = 10 + plot.stage * 7;
  // Leaves: three arcs fanning out, coloured per crop.
  ctx.fillStyle = crop.leaf;
  for (const a of [-0.6, 0, 0.6]) {
    ctx.beginPath();
    ctx.ellipse(cx + Math.sin(a) * size * 0.5 + sway, cy + 8 - size * 0.55, size * 0.42, size * 0.62, a, 0, 6.29);
    ctx.fill();
  }
  if (plot.stage >= 3) {
    // Bud / fruit: the crop's own colour, drawn as a cluster.
    ctx.fillStyle = crop.id === 'carrot' ? '#e8862e' : crop.leaf;
    ctx.beginPath();
    ctx.arc(cx + sway, cy - size * 0.35, 7 + plot.stage, 0, 6.29);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath();
    ctx.arc(cx + sway - 3, cy - size * 0.35 - 3, 2.5, 0, 6.29);
    ctx.fill();
  }
  if (plot.stage >= 4) {
    // Ripe: a golden glow ring so the eye finds harvests at a glance.
    const pulse = 0.5 + 0.3 * Math.sin(time * 4 + plot.col);
    ctx.strokeStyle = `rgba(255,215,0,${pulse})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, size + 10, 0, 6.29);
    ctx.stroke();
    ctx.fillStyle = '#ffd700';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText('★ RIPE', cx, r.y + r.h - 6);
  }
  if (plot.fertilized) {
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText('✿', r.x + r.w - 10, r.y + 14);
  }
}

function drawPest(ctx, pest, time) {
  const base = plotRect(
    Math.max(0, Math.min(9, Math.floor(pest.x))),
    Math.max(0, Math.min(4, Math.floor(pest.y))),
  );
  const fx = pest.x - Math.floor(pest.x);
  const fy = pest.y - Math.floor(pest.y);
  const cx = base.x + fx * (base.w + 6) + base.w / 2 + Math.sin(pest.wobble) * 4;
  const cy = base.y + fy * (base.h + 6) + base.h / 2;
  ctx.fillStyle = pest.color;
  ctx.beginPath();
  ctx.arc(cx, cy, 13, 0, 6.29);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(pest.icon, cx, cy + 5);
  // hp pips above the pest.
  ctx.fillStyle = '#222';
  for (let i = 0; i < pest.maxHp; i += 1) {
    ctx.beginPath();
    ctx.arc(cx - 8 + i * 8, cy - 20, 3, 0, 6.29);
    ctx.fillStyle = i < pest.hp ? '#ff5252' : 'rgba(255,255,255,0.4)';
    ctx.fill();
  }
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 10px sans-serif';
  ctx.fillText(pest.name.toUpperCase(), cx, cy + 26);
}

function drawPlayer(ctx, state, time) {
  const base = plotRect(
    Math.max(0, Math.min(9, Math.floor(state.player.px))),
    Math.max(0, Math.min(4, Math.floor(state.player.py))),
  );
  const fx = state.player.px - Math.floor(state.player.px);
  const fy = state.player.py - Math.floor(state.player.py);
  const px = base.x + fx * (base.w + 6) + base.w / 2;
  const py = base.y + fy * (base.h + 6) + base.h / 2;
  const bob = state.player.moving ? Math.sin(time * 10) * 2 : 0;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(px, py + 22, 16, 5, 0, 0, 6.29);
  ctx.fill();
  // Body: straw hat, green apron, boots.
  ctx.fillStyle = '#f2c531';
  ctx.beginPath();
  ctx.arc(px, py - 14 + bob, 11, 0, 6.29);
  ctx.fill();
  ctx.fillStyle = '#d9a404';
  ctx.fillRect(px - 15, py - 16 + bob, 30, 4);
  ctx.fillStyle = '#2e7d32';
  roundRect(ctx, px - 10, py - 4 + bob, 20, 18, 6);
  ctx.fill();
  ctx.fillStyle = '#6b4f2a';
  ctx.fillRect(px - 9, py + 14 + bob, 7, 8);
  ctx.fillRect(px + 2, py + 14 + bob, 7, 8);
  // The watering can, held out in front, tipped when watering.
  const canX = px + 16 * state.player.facing;
  ctx.fillStyle = '#5da9dd';
  roundRect(ctx, canX - 8, py - 2 + bob, 18, 12, 4);
  ctx.fill();
  ctx.strokeStyle = '#5da9dd';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(canX + 8, py + 2 + bob);
  ctx.lineTo(canX + 18, py - 4 + bob);
  ctx.stroke();
  if (state.player.watering > 0) {
    ctx.fillStyle = 'rgba(90,160,255,0.8)';
    for (let i = 0; i < 5; i += 1) {
      ctx.beginPath();
      ctx.arc(canX + 20 + i * 2, py + 4 + i * 5, 2.5, 0, 6.29);
      ctx.fill();
    }
  }
}

function drawPond(ctx, state, time) {
  ctx.fillStyle = '#2f7fc2';
  roundRect(ctx, POND.x, POND.y, POND.w, POND.h, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 2; i += 1) {
    ctx.beginPath();
    ctx.ellipse(POND.x + 258 + i * 18, POND.y + 14 + i * 12, 20 - i * 5, 5, 0, 0, 6.29);
    ctx.stroke();
  }
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('💧 POND — click to refill', POND.x + 10, POND.y + 17);
  ctx.fillText(`Tank ${state.water}/${state.waterCap}`, POND.x + 10, POND.y + 33);
  void time;
}

/** Day progress: sun arc across the bar, storm warning on day 7. */
function drawDayBar(ctx, state) {
  ctx.fillStyle = 'rgba(20,28,18,0.82)';
  roundRect(ctx, DAYBAR.x, DAYBAR.y, DAYBAR.w, DAYBAR.h, 10);
  ctx.fill();
  const frac = Math.min(1, state.dayClock / DAY_LENGTH_S);
  ctx.fillStyle = '#ffd94d';
  roundRect(ctx, DAYBAR.x + 4, DAYBAR.y + 4, (DAYBAR.w - 8) * frac, DAYBAR.h - 8, 6);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(
    state.storm ? `⛈ ${state.storm.name} — PHASE ${state.storm.phase + 1}/3` : `☀ Day ${state.day} — ${Math.round(frac * 100)}% through the day`,
    DAYBAR.x + DAYBAR.w / 2, DAYBAR.y + 25,
  );
}

function drawRain(ctx, time) {
  ctx.strokeStyle = 'rgba(180,210,255,0.55)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 70; i += 1) {
    const x = ((i * 173 + time * 420) % 1300) - 10;
    const y = ((i * 97 + time * 640) % 760) - 20;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 6, y + 16);
    ctx.stroke();
  }
}

export { CROPS };
