// Harbour Lights Cup — team intelligence: pressing, support runs, goalkeeping.
// Each AI player picks a target every frame, then steers toward it.
// The active home player is human-controlled; every other player runs here.
// Actions ('shoot' / 'pass') are decided here and executed by the caller
// through the world's own shoot/pass functions.

import { AI, BALL, PITCH, PLAYER, TEAMS } from './config.js';
import { passBall, pitchCenterY, pitchWidth, shootBall, steerPlayer } from './world.js';

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

function ownGoalX(teamKey) {
  return teamKey === 'home' ? PITCH.left : PITCH.right;
}

function attackGoalX(teamKey) {
  return teamKey === 'home' ? PITCH.right : PITCH.left;
}

function ballThreat(world, teamKey) {
  const ball = world.ball;
  const gx = ownGoalX(teamKey);
  return Math.abs(ball.x - gx) < 340;
}

export function thinkKeeper(world, keeper, dt) {
  const ball = world.ball;
  const cy = pitchCenterY();
  const gx = ownGoalX(keeper.team);
  const line = keeper.team === 'home' ? gx + AI.keeperLine : gx - AI.keeperLine;
  // Track the ball's height, clamped to the mouth, and step out when it
  // comes close; dive when a fast ball is inside range.
  const targetY = cy + clamp01((ball.y - cy + PITCH.goalHalf) / (PITCH.goalHalf * 2)) * PITCH.goalHalf * 2 - PITCH.goalHalf;
  const near = Math.abs(ball.x - gx) < AI.keeperDiveRange;
  const fast = Math.hypot(ball.vx, ball.vy) > 420;
  const diving = near && fast && ball.lastTouch !== keeper.team;
  const tx = diving ? ball.x * 0.35 + line * 0.65 : line;
  const ty = diving ? ball.y : targetY;
  const speed = diving ? AI.keeperDiveSpeed : PLAYER.keeperSpeed;
  keeper.dive = diving ? 0.35 : keeper.dive;
  steerPlayer(keeper, tx, ty, speed, dt);
}

export function thinkOutfield(world, player, dt, sharpness) {
  const ball = world.ball;
  const team = player.team === 'home' ? TEAMS.home : TEAMS.away;
  const mates = player.team === 'home' ? world.home : world.away;
  const foes = player.team === 'home' ? world.away : world.home;
  const carrier = world.carrier;

  // Who on my team is closest to the ball? Only that player presses.
  let closest = null;
  let closestD = Infinity;
  for (const m of mates) {
    if (m.role === 'keeper') continue;
    const d = Math.hypot(m.x - ball.x, m.y - ball.y);
    if (d < closestD) {
      closestD = d;
      closest = m;
    }
  }
  const iPress = closest === player;

  // If I carry the ball, drive at the goal and shoot in range.
  if (carrier === player) {
    const gx = attackGoalX(player.team);
    const cy = pitchCenterY();
    const distGoal = Math.hypot(gx - ball.x, cy - ball.y);
    const range = player.team === 'away' ? AI.awayShotRange : 300;
    // Pressured carrier with a mate ahead: pass out of trouble.
    let nearestFoe = null;
    let foeD = Infinity;
    for (const f of foes) {
      const d = Math.hypot(f.x - player.x, f.y - player.y);
      if (d < foeD) {
        foeD = d;
        nearestFoe = f;
      }
    }
    if (nearestFoe && foeD < 55 && world.random() < 0.5) return 'pass';
    if (distGoal < range) {
      const aimY = cy + (player.number % 2 === 0 ? -34 : 34);
      steerPlayer(player, gx, aimY, PLAYER.runSpeed * sharpness, dt);
      return 'shoot';
    }
    // Dribble toward goal, veering away from the nearest foe.
    let tx = gx;
    let ty = cy + (player.y - cy) * 0.25;
    if (nearestFoe && foeD < 90) {
      ty += player.y < nearestFoe.y ? -70 : 70;
    }
    steerPlayer(player, tx, ty, PLAYER.runSpeed * sharpness, dt);
    return 'carry';
  }

  // Press the carrier when I am the designated presser.
  if (iPress) {
    const targetX = ball.x + ball.vx * 0.12;
    const targetY = ball.y + ball.vy * 0.12;
    steerPlayer(player, targetX, targetY, PLAYER.runSpeed * sharpness, dt);
    return 'press';
  }

  // Otherwise hold a supporting shape: stay goal-side of the ball when we
  // are defending, push up when we attack, always keep the formation.
  const attackBias = carrier && carrier.team === player.team ? 0.16 : -0.1;
  const homeBias = (ball.x - (PITCH.left + pitchWidth() / 2)) * 0.22;
  let tx = player.homeX + homeBias + attackBias * pitchWidth() * team.attackDir;
  let ty = player.homeY + (ball.y - pitchCenterY()) * 0.18;
  // Defenders drop deeper when the ball threatens our goal.
  if (ballThreat(world, player.team) && (player.role === 'defender' || player.role === 'midfield')) {
    tx = ownGoalX(player.team) + (player.team === 'home' ? 150 : -150) + (player.homeX - ownGoalX(player.team)) * 0.3;
  }
  // The striker makes a run toward the far post when a mate carries it.
  if (player.role === 'striker' && carrier && carrier.team === player.team) {
    tx = attackGoalX(player.team) - team.attackDir * 150;
    ty = ball.y > pitchCenterY() ? PITCH.top + 150 : PITCH.bottom - 150;
  }
  steerPlayer(player, tx, ty, PLAYER.runSpeed * 0.82 * sharpness, dt);
  return 'support';
}

function stepOne(world, player, dt, sharpness) {
  if (player.role === 'keeper') {
    thinkKeeper(world, player, dt);
    return;
  }
  const action = thinkOutfield(world, player, dt, sharpness);
  if (action === 'shoot' && world.carrier === player) shootBall(world, player);
  if (action === 'pass' && world.carrier === player) passBall(world, player);
}

export function stepTeams(world, dt, humanActive) {
  // Away team: always AI. Home team: AI for everyone except the human.
  for (const p of world.away) stepOne(world, p, dt, AI.awayPressSpeed);
  for (let i = 0; i < world.home.length; i++) {
    if (humanActive && i === world.active) continue;
    stepOne(world, world.home[i], dt, AI.homeSupportSpeed);
  }
}

export { BALL };
