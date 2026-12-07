// Harbour Lights Cup — canvas renderer: dusk harbour backdrop, striped
// pitch, players, ball, particles, scoreboard, and match screens.
// All drawing is deterministic: crowd dots and light positions come from a
// fixed seeded table, and screen shake is a sine of the match clock.

import { HUD, PITCH, PLAYER, TEAMS, VIEW } from './config.js';
import { formatClock, pitchCenterY } from './world.js';
import { makeRandom } from './random.js';

const crowdRandom = makeRandom(20261207);
const CROWD = [];
for (let i = 0; i < 340; i++) {
  CROWD.push({
    x: crowdRandom(),
    y: crowdRandom(),
    c: ['#ffd94a', '#ff9de2', '#7ee787', '#e8e8e8', '#8fb8ff'][Math.floor(crowdRandom() * 5)],
  });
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

function drawSkyline(ctx) {
  // Dusk gradient over the whole frame, then the harbour silhouette band.
  const sky = ctx.createLinearGradient(0, 0, 0, PITCH.top);
  sky.addColorStop(0, '#1b2350');
  sky.addColorStop(0.55, '#4a2c66');
  sky.addColorStop(1, '#c65f3c');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, PITCH.top);
  // Low sun.
  const sun = ctx.createRadialGradient(1060, 74, 2, 1060, 74, 60);
  sun.addColorStop(0, 'rgba(255, 214, 130, 0.95)');
  sun.addColorStop(0.4, 'rgba(255, 170, 90, 0.45)');
  sun.addColorStop(1, 'rgba(255, 170, 90, 0)');
  ctx.fillStyle = sun;
  ctx.fillRect(980, 0, 180, PITCH.top);
  // Cranes and containers, dark against the dusk.
  ctx.fillStyle = '#141a2e';
  ctx.fillRect(120, 58, 210, 10);
  ctx.fillRect(150, 30, 8, 38);
  ctx.fillRect(150, 30, 64, 6);
  ctx.fillRect(300, 42, 8, 26);
  ctx.fillRect(300, 42, 52, 5);
  ctx.fillRect(880, 62, 150, 8);
  ctx.fillRect(905, 40, 7, 30);
  ctx.fillRect(905, 40, 48, 5);
  ctx.fillRect(60, 66, 46, 8);
  ctx.fillRect(1120, 66, 60, 8);
  // Water shimmer at the bottom of the band.
  ctx.fillStyle = '#233a5e';
  ctx.fillRect(0, 82, VIEW.width, 10);
  ctx.fillStyle = 'rgba(255, 190, 110, 0.5)';
  for (let x = 0; x < VIEW.width; x += 46) {
    ctx.fillRect(x + ((x * 7) % 23), 85, 18, 2);
  }
  // String lights across the stands.
  ctx.strokeStyle = 'rgba(255, 217, 74, 0.85)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, 60);
  ctx.quadraticCurveTo(VIEW.width / 2, 76, VIEW.width, 58);
  ctx.stroke();
  ctx.fillStyle = '#ffd94a';
  for (let x = 24; x < VIEW.width; x += 42) {
    const y = 60 + Math.sin((x / VIEW.width) * Math.PI) * 8;
    ctx.beginPath();
    ctx.arc(x, y, 2, 0, Math.PI * 2);
    ctx.fill();
  }
  // Floodlight towers with glow.
  for (const fx of [90, VIEW.width - 90]) {
    const glow = ctx.createRadialGradient(fx, 30, 2, fx, 30, 90);
    glow.addColorStop(0, 'rgba(255, 244, 200, 0.9)');
    glow.addColorStop(0.35, 'rgba(255, 244, 200, 0.25)');
    glow.addColorStop(1, 'rgba(255, 244, 200, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(fx - 90, 0, 180, 120);
    ctx.fillStyle = '#0e1424';
    ctx.fillRect(fx - 3, 18, 6, 46);
    ctx.fillStyle = '#fff6cf';
    ctx.fillRect(fx - 26, 8, 52, 12);
    ctx.fillStyle = '#0e1424';
    for (let i = 0; i < 4; i++) ctx.fillRect(fx - 22 + i * 12, 11, 7, 6);
  }
  // Crowd strip along the bottom of the band.
  ctx.fillStyle = '#0c1226';
  ctx.fillRect(0, 66, VIEW.width, PITCH.top - 66);
  for (const dot of CROWD) {
    ctx.fillStyle = dot.c;
    ctx.fillRect(4 + dot.x * (VIEW.width - 8), 69 + dot.y * 20, 2, 2);
  }
}

function drawPitch(ctx) {
  const { left, right, top, bottom } = PITCH;
  // Mowed stripes.
  const stripes = 10;
  const sw = (right - left) / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#2f9e44' : '#2a8f3c';
    ctx.fillRect(left + i * sw, top, sw + 1, bottom - top);
  }
  // Subtle vignette toward the touchlines.
  const vig = ctx.createLinearGradient(0, top, 0, bottom);
  vig.addColorStop(0, 'rgba(0,0,0,0.16)');
  vig.addColorStop(0.12, 'rgba(0,0,0,0)');
  vig.addColorStop(0.88, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(0,0,0,0.16)');
  ctx.fillStyle = vig;
  ctx.fillRect(left, top, right - left, bottom - top);
  // Lines.
  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = PITCH.lineWidth;
  ctx.strokeRect(left, top, right - left, bottom - top);
  ctx.beginPath();
  ctx.moveTo((left + right) / 2, top);
  ctx.lineTo((left + right) / 2, bottom);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc((left + right) / 2, pitchCenterY(), 58, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc((left + right) / 2, pitchCenterY(), 3, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  // Penalty boxes.
  ctx.strokeRect(left, pitchCenterY() - 96, 110, 192);
  ctx.strokeRect(right - 110, pitchCenterY() - 96, 110, 192);
  ctx.strokeRect(left, pitchCenterY() - 52, 46, 104);
  ctx.strokeRect(right - 46, pitchCenterY() - 52, 46, 104);
  // Penalty spots and corner arcs.
  ctx.beginPath();
  ctx.arc(left + 78, pitchCenterY(), 3, 0, Math.PI * 2);
  ctx.arc(right - 78, pitchCenterY(), 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(left, top, 14, 0, Math.PI / 2);
  ctx.arc(right, top, 14, Math.PI / 2, Math.PI);
  ctx.arc(right, bottom, 14, Math.PI, Math.PI * 1.5);
  ctx.arc(left, bottom, 14, Math.PI * 1.5, Math.PI * 2);
  ctx.stroke();
  // Corner flags.
  ctx.strokeStyle = '#ffd94a';
  ctx.lineWidth = 2;
  for (const [fx, fy, dir] of [
    [left, top, 1],
    [right, top, -1],
    [left, bottom, 1],
    [right, bottom, -1],
  ]) {
    ctx.beginPath();
    ctx.moveTo(fx, fy);
    ctx.lineTo(fx, fy + (fy === top ? 16 : -16));
    ctx.stroke();
    ctx.fillStyle = '#ffd94a';
    ctx.beginPath();
    ctx.moveTo(fx, fy + (fy === top ? 16 : -16));
    ctx.lineTo(fx + dir * 12, fy + (fy === top ? 12 : -12));
    ctx.lineTo(fx, fy + (fy === top ? 8 : -8));
    ctx.closePath();
    ctx.fill();
  }
}

function drawGoals(ctx) {
  const cy = pitchCenterY();
  for (const side of ['left', 'right']) {
    const gx = side === 'left' ? PITCH.left : PITCH.right;
    const dir = side === 'left' ? -1 : 1;
    // Net box behind the line.
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(Math.min(gx, gx + dir * PITCH.goalDepth), cy - PITCH.goalHalf, PITCH.goalDepth, PITCH.goalHalf * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 4; i++) {
      const y = cy - PITCH.goalHalf + (i * PITCH.goalHalf * 2) / 4;
      ctx.beginPath();
      ctx.moveTo(gx, y);
      ctx.lineTo(gx + dir * PITCH.goalDepth, y);
      ctx.stroke();
    }
    for (let i = 1; i < 3; i++) {
      const x = gx + dir * ((i * PITCH.goalDepth) / 3);
      ctx.beginPath();
      ctx.moveTo(x, cy - PITCH.goalHalf);
      ctx.lineTo(x, cy + PITCH.goalHalf);
      ctx.stroke();
    }
    // Posts.
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(gx - 3, cy - PITCH.goalHalf - 3, 6, 6);
    ctx.fillRect(gx - 3, cy + PITCH.goalHalf - 3, 6, 6);
    ctx.fillRect(gx - 2, cy - PITCH.goalHalf, 4, PITCH.goalHalf * 2);
  }
}

function drawPlayers(ctx, world) {
  const all = [...world.away, ...world.home];
  for (const p of all) {
    const team = p.team === 'home' ? TEAMS.home : TEAMS.away;
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.ellipse(p.x + 2, p.y + 9, 12, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    // Body.
    ctx.fillStyle = team.colour;
    ctx.beginPath();
    ctx.arc(p.x, p.y, PLAYER.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = team.dark;
    ctx.stroke();
    // Chest trim.
    ctx.strokeStyle = team.trim;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, PLAYER.radius - 5, -0.6, 0.6);
    ctx.stroke();
    // Number.
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(p.number), p.x, p.y + 0.5);
    // Facing tick.
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(p.x + p.faceX * (PLAYER.radius - 2), p.y + p.faceY * (PLAYER.radius - 2));
    ctx.lineTo(p.x + p.faceX * (PLAYER.radius + 5), p.y + p.faceY * (PLAYER.radius + 5));
    ctx.stroke();
    // Active player ring.
    if (world.phase === 'play' && p.team === 'home' && world.home.indexOf(p) === world.active) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(p.x, p.y, PLAYER.radius + 5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(p.x, p.y - PLAYER.radius - 13);
      ctx.lineTo(p.x - 5, p.y - PLAYER.radius - 6);
      ctx.lineTo(p.x + 5, p.y - PLAYER.radius - 6);
      ctx.closePath();
      ctx.fill();
    }
    // Keeper gloves: lighter cuffs.
    if (p.role === 'keeper') {
      ctx.fillStyle = '#ffd94a';
      ctx.beginPath();
      ctx.arc(p.x - 8, p.y + 6, 3, 0, Math.PI * 2);
      ctx.arc(p.x + 8, p.y + 6, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawBall(ctx, world) {
  const b = world.ball;
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(b.x + 2, b.y + 6, 7, 3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(b.x, b.y, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#222222';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = '#222222';
  ctx.beginPath();
  ctx.arc(b.x, b.y, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(b.x - 4, b.y - 3, 1.2, 0, Math.PI * 2);
  ctx.arc(b.x + 4, b.y - 3, 1.2, 0, Math.PI * 2);
  ctx.arc(b.x, b.y + 4, 1.2, 0, Math.PI * 2);
  ctx.fill();
}

function drawParticles(ctx, world) {
  for (const pt of world.particles) {
    const alpha = Math.max(0, Math.min(1, pt.life));
    ctx.globalAlpha = alpha;
    ctx.fillStyle = pt.colour;
    if (pt.kind === 'confetti') {
      ctx.save();
      ctx.translate(pt.x, pt.y);
      ctx.rotate(pt.rot);
      ctx.fillRect(-pt.size / 2, -pt.size / 4, pt.size, pt.size / 2);
      ctx.restore();
    } else {
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size * alpha, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

function drawHud(ctx, world) {
  // Bar.
  const bar = ctx.createLinearGradient(0, 0, 0, HUD.height);
  bar.addColorStop(0, '#101a33');
  bar.addColorStop(1, '#0a1226');
  ctx.fillStyle = bar;
  ctx.fillRect(0, 0, VIEW.width, HUD.height);
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(0, HUD.height - 1, VIEW.width, 1);
  ctx.textBaseline = 'middle';
  // Home block.
  ctx.textAlign = 'left';
  ctx.fillStyle = TEAMS.home.colour;
  roundRect(ctx, 18, 10, 16, 32, 4);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 21px system-ui, sans-serif';
  ctx.fillText(TEAMS.home.name.toUpperCase(), 42, 27);
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(String(world.score.home), 452, 28);
  // Clock, centre.
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd94a';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText(formatClock(world.clock), VIEW.width / 2, 26);
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.font = 'bold 10px system-ui, sans-serif';
  ctx.fillText('HARBOUR LIGHTS CUP', VIEW.width / 2, 45);
  // Away block.
  ctx.textAlign = 'left';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(String(world.score.away), 828, 28);
  ctx.font = 'bold 21px system-ui, sans-serif';
  ctx.fillText(TEAMS.away.name.toUpperCase(), 862, 27);
  ctx.fillStyle = TEAMS.away.colour;
  roundRect(ctx, 1246, 10, 16, 32, 4);
  ctx.fill();
  // Phase tag.
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.font = 'bold 11px system-ui, sans-serif';
  const tag = world.phase === 'fulltime' ? 'FULL TIME' : world.phase === 'goal' ? 'GOAL' : world.phase === 'title' ? 'KICK-OFF' : 'LIVE';
  ctx.fillText(tag, 1240, 45);
  ctx.textAlign = 'left';
  ctx.fillText(world.phase === 'play' ? 'WASD move · SPACE shoot · X pass · CLICK switch' : '', 18, 45);
}

function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(8, 12, 28, 0.62)';
  ctx.fillRect(0, HUD.height, VIEW.width, VIEW.height - HUD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd94a';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText('M A K E . F U N   P R E S E N T S', VIEW.width / 2, 132);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillText('HARBOUR LIGHTS CUP', VIEW.width / 2, 190);
  ctx.fillStyle = '#9fc3ff';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText('Five-a-side soccer under the floodlights', VIEW.width / 2, 226);
  ctx.fillStyle = '#ffffff';
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText('Harbour Blues  vs  Sunset Reds  ·  2-minute match  ·  most goals wins', VIEW.width / 2, 262);
  const pulse = 0.65 + 0.35 * Math.sin(world.phaseTime * 3);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#ffd94a';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText('Press ENTER or click to kick off', VIEW.width / 2, 316);
  ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText('WASD / arrows — move    SPACE — shoot    X — pass    TAB / click — switch player', VIEW.width / 2, 352);
  ctx.fillText('Mouse — click a teammate to take control of them', VIEW.width / 2, 376);
}

function drawGoalBanner(ctx, world) {
  const t = MATCH_BANNER_T(world);
  ctx.textAlign = 'center';
  ctx.save();
  ctx.translate(VIEW.width / 2, 210);
  ctx.scale(t, t);
  ctx.fillStyle = 'rgba(8, 12, 28, 0.72)';
  roundRect(ctx, -260, -58, 520, 116, 14);
  ctx.fill();
  ctx.strokeStyle = '#ffd94a';
  ctx.lineWidth = 3;
  roundRect(ctx, -260, -58, 520, 116, 14);
  ctx.stroke();
  ctx.fillStyle = '#ffd94a';
  ctx.font = 'bold 52px system-ui, sans-serif';
  ctx.fillText('GOAL!', 0, -8);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText(world.banner.replace('GOAL! ', ''), 0, 32);
  ctx.restore();
}

function MATCH_BANNER_T(world) {
  const p = Math.min(1, world.phaseTime / 0.25);
  return 0.7 + 0.3 * p;
}

function drawFullTime(ctx, world) {
  ctx.fillStyle = 'rgba(8, 12, 28, 0.66)';
  ctx.fillRect(0, HUD.height, VIEW.width, VIEW.height - HUD.height);
  const home = world.score.home;
  const away = world.score.away;
  const result = home > away ? 'HARBOUR BLUES WIN THE CUP!' : home < away ? 'SUNSET REDS TAKE IT' : 'DEAD LEVEL — A DRAW UNDER THE LIGHTS';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd94a';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText('FULL TIME', VIEW.width / 2, 140);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 46px system-ui, sans-serif';
  ctx.fillText(`${TEAMS.home.short}  ${home} — ${away}  ${TEAMS.away.short}`, VIEW.width / 2, 196);
  ctx.fillStyle = '#9fc3ff';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText(result, VIEW.width / 2, 238);
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.font = '16px system-ui, sans-serif';
  const scorers = world.goals
    .map((g) => `${g.team === 'home' ? TEAMS.home.short : TEAMS.away.short} ${formatClock(g.clock)}`)
    .join('   ·   ');
  ctx.fillText(scorers === '' ? 'No goals — a goalless harbour classic' : `Goals:  ${scorers}`, VIEW.width / 2, 272);
  const pulse = 0.65 + 0.35 * Math.sin(world.phaseTime * 3);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#ffd94a';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText('Press R or click to play again', VIEW.width / 2, 316);
  ctx.globalAlpha = 1;
}

export function render(world, ctx) {
  ctx.save();
  if (world.shake > 0.2) {
    const mag = world.shake;
    const sx = Math.sin(world.phaseTime * 47) * mag * 0.6;
    const sy = Math.cos(world.phaseTime * 39) * mag * 0.6;
    ctx.translate(sx, sy);
  }
  drawSkyline(ctx);
  drawPitch(ctx);
  drawGoals(ctx);
  drawPlayers(ctx, world);
  drawBall(ctx, world);
  drawParticles(ctx, world);
  ctx.restore();
  drawHud(ctx, world);
  if (world.phase === 'title') drawTitle(ctx, world);
  if (world.phase === 'goal' && world.bannerTime > 0) drawGoalBanner(ctx, world);
  if (world.phase === 'fulltime') drawFullTime(ctx, world);
  // Bottom hint strip.
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.font = '11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('Harbour Lights Cup · a make.fun game · no network, no downloads — just football', VIEW.width / 2, VIEW.height - 8);
}
