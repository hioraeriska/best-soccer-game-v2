// Harbour Lights Cup — match state, kickoff, physics, goals, particles.
// Pure simulation: no drawing, no sound, no DOM. The renderer reads this.

import { AI, BALL, FORMATION, MATCH, NUMBERS, PITCH, PLAYER, TEAMS } from './config.js';
import { makeRandom, rangeRandom } from './random.js';

export function pitchCenterY() {
  return (PITCH.top + PITCH.bottom) / 2;
}

export function pitchWidth() {
  return PITCH.right - PITCH.left;
}

export function pitchHeight() {
  return PITCH.bottom - PITCH.top;
}

function makePlayer(team, slot, x, y) {
  return {
    team: team.key,
    role: slot.role,
    number: NUMBERS[slot.index],
    x,
    y,
    vx: 0,
    vy: 0,
    faceX: team.attackDir,
    faceY: 0,
    tackleTimer: 0,
    homeX: x,
    homeY: y,
    dive: 0,
  };
}

function placeTeam(world, team, kickoffTeam) {
  const players = [];
  const w = pitchWidth();
  const h = pitchHeight();
  FORMATION.forEach((slot, i) => {
    const fx = team.attackDir === 1 ? slot.x : 1 - slot.x;
    const x = PITCH.left + fx * w;
    const y = PITCH.top + slot.y * h;
    const p = makePlayer(team, { ...slot, index: i }, x, y);
    players.push(p);
  });
  // The kicking-off team's striker starts beside the ball.
  if (team.key === kickoffTeam) {
    const striker = players.find((p) => p.role === 'striker');
    striker.x = PITCH.left + w / 2 + team.attackDir * -26;
    striker.y = pitchCenterY() + 14;
    striker.homeX = striker.x;
    striker.homeY = striker.y;
  }
  return players;
}

export function createWorld(seed) {
  const random = makeRandom(seed);
  const world = {
    seed,
    random,
    phase: 'title',
    phaseTime: 0,
    clock: MATCH.seconds,
    score: { home: 0, away: 0 },
    goals: [],
    ball: { x: PITCH.left + pitchWidth() / 2, y: pitchCenterY(), vx: 0, vy: 0, lastTouch: 'home' },
    home: [],
    away: [],
    active: 4,
    carrier: null,
    particles: [],
    shake: 0,
    banner: '',
    bannerTime: 0,
    lastEvent: '',
    kickoffTeam: 'home',
    attractSteps: 0,
    attract: false,
  };
  world.home = placeTeam(world, TEAMS.home, 'home');
  world.away = placeTeam(world, TEAMS.away, 'home');
  return world;
}

export function resetKickoff(world, kickoffTeam) {
  world.kickoffTeam = kickoffTeam;
  world.home = placeTeam(world, TEAMS.home, kickoffTeam);
  world.away = placeTeam(world, TEAMS.away, kickoffTeam);
  world.ball.x = PITCH.left + pitchWidth() / 2;
  world.ball.y = pitchCenterY();
  world.ball.vx = 0;
  world.ball.vy = 0;
  world.ball.lastTouch = kickoffTeam;
  world.carrier = null;
  world.active = 4;
  world.phase = 'kickoff';
  world.phaseTime = 0;
}

export function startMatch(world) {
  world.score = { home: 0, away: 0 };
  world.goals = [];
  world.clock = MATCH.seconds;
  world.banner = '';
  world.lastEvent = '';
  resetKickoff(world, 'home');
}

export function formatClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${r < 10 ? '0' : ''}${r}`;
}

function clampPlayer(p) {
  const margin = PLAYER.radius;
  p.x = Math.max(PITCH.left + margin, Math.min(PITCH.right - margin, p.x));
  p.y = Math.max(PITCH.top + margin, Math.min(PITCH.bottom - margin, p.y));
  if (p.role === 'keeper') {
    const ownGoalX = p.team === 'home' ? PITCH.left : PITCH.right;
    const line = AI.keeperLine + PLAYER.radius;
    if (p.team === 'home') p.x = Math.max(ownGoalX + 6, Math.min(ownGoalX + line, p.x));
    else p.x = Math.max(ownGoalX - line, Math.min(ownGoalX - 6, p.x));
    p.y = Math.max(pitchCenterY() - PITCH.goalHalf - 34, Math.min(pitchCenterY() + PITCH.goalHalf + 34, p.y));
  }
}

function steerPlayer(p, tx, ty, speed, dt) {
  const dx = tx - p.x;
  const dy = ty - p.y;
  const d = Math.hypot(dx, dy);
  if (d < 2) {
    p.vx *= 0.8;
    p.vy *= 0.8;
    return;
  }
  const want = Math.min(speed, (d / 0.12) * 0.6 + 40);
  const ax = (dx / d) * PLAYER.accel;
  const ay = (dy / d) * PLAYER.accel;
  p.vx += ax * dt;
  p.vy += ay * dt;
  const sp = Math.hypot(p.vx, p.vy);
  if (sp > want) {
    p.vx = (p.vx / sp) * want;
    p.vy = (p.vy / sp) * want;
  }
  if (sp > 12) {
    p.faceX = p.vx / sp;
    p.faceY = p.vy / sp;
  }
}

function movePlayer(p, dt) {
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  p.vx *= 0.86;
  p.vy *= 0.86;
  if (p.tackleTimer > 0) p.tackleTimer -= dt;
  if (p.dive > 0) p.dive -= dt;
  clampPlayer(p);
}

function ballSpeed(ball) {
  return Math.hypot(ball.vx, ball.vy);
}

function nearestPlayer(players, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const p of players) {
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return { player: best, dist: bestD };
}

function updateCarrier(world) {
  const ball = world.ball;
  const speed = ballSpeed(ball);
  world.carrier = null;
  if (speed > 320) return;
  const all = [...world.home, ...world.away];
  const { player, dist } = nearestPlayer(all, ball.x, ball.y);
  if (player && dist < PLAYER.radius + BALL.radius + 6) world.carrier = player;
}

function dribbleBall(world, dt) {
  const ball = world.ball;
  const c = world.carrier;
  if (!c) return;
  const tx = c.x + c.faceX * BALL.dribbleOffset;
  const ty = c.y + c.faceY * BALL.dribbleOffset;
  ball.x += (tx - ball.x) * Math.min(1, dt * 14);
  ball.y += (ty - ball.y) * Math.min(1, dt * 14);
  ball.vx = c.vx * BALL.dribbleSpeed;
  ball.vy = c.vy * BALL.dribbleSpeed;
}

function trySteal(world) {
  const ball = world.ball;
  const c = world.carrier;
  if (!c) return;
  const foes = c.team === 'home' ? world.away : world.home;
  for (const foe of foes) {
    if (foe.tackleTimer > 0) continue;
    const d = Math.hypot(foe.x - ball.x, foe.y - ball.y);
    if (d < BALL.stealRadius + PLAYER.radius) {
      foe.tackleTimer = PLAYER.tackleCooldown;
      const push = 240 + world.random() * 120;
      const ang = Math.atan2(ball.y - foe.y, ball.x - foe.x) + (world.random() - 0.5) * 0.9;
      ball.vx = Math.cos(ang) * push;
      ball.vy = Math.sin(ang) * push;
      ball.lastTouch = foe.team;
      world.carrier = null;
      spawnPuff(world, ball.x, ball.y, 5);
      return;
    }
  }
}

function bounceBall(world, dt) {
  const ball = world.ball;
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  const decay = Math.exp(-BALL.friction * dt);
  ball.vx *= decay;
  ball.vy *= decay;
  const cy = pitchCenterY();
  const inMouth = Math.abs(ball.y - cy) < PITCH.goalHalf - BALL.radius;
  if (ball.y < PITCH.top + BALL.radius) {
    ball.y = PITCH.top + BALL.radius;
    ball.vy = Math.abs(ball.vy) * 0.62;
  }
  if (ball.y > PITCH.bottom - BALL.radius) {
    ball.y = PITCH.bottom - BALL.radius;
    ball.vy = -Math.abs(ball.vy) * 0.62;
  }
  if (!inMouth) {
    if (ball.x < PITCH.left + BALL.radius) {
      ball.x = PITCH.left + BALL.radius;
      ball.vx = Math.abs(ball.vx) * 0.62;
    }
    if (ball.x > PITCH.right - BALL.radius) {
      ball.x = PITCH.right - BALL.radius;
      ball.vx = -Math.abs(ball.vx) * 0.62;
    }
  }
  if (ballSpeed(ball) > BALL.maxSpeed) {
    const s = BALL.maxSpeed / ballSpeed(ball);
    ball.vx *= s;
    ball.vy *= s;
  }
}

function deflectBall(world) {
  // A fast loose ball hitting a player deflects off them (a save, a block,
  // a clearance) instead of passing through. The keeper damps it hardest.
  const ball = world.ball;
  if (ballSpeed(ball) < 60) return;
  for (const p of [...world.home, ...world.away]) {
    if (world.carrier === p) continue;
    const dx = ball.x - p.x;
    const dy = ball.y - p.y;
    const d = Math.hypot(dx, dy);
    const min = PLAYER.radius + BALL.radius;
    if (d >= min || d < 0.01) continue;
    const nx = dx / d;
    const ny = dy / d;
    ball.x = p.x + nx * min;
    ball.y = p.y + ny * min;
    const vn = ball.vx * nx + ball.vy * ny;
    if (vn < 0) {
      const damp = p.role === 'keeper' ? 0.3 : 0.55;
      ball.vx -= (1 + damp) * vn * nx;
      ball.vy -= (1 + damp) * vn * ny;
      ball.vx += (world.random() - 0.5) * 90;
      ball.vy += (world.random() - 0.5) * 90;
      ball.lastTouch = p.team;
      spawnPuff(world, ball.x, ball.y, 3);
    }
  }
}

function checkGoal(world) {
  const ball = world.ball;
  const cy = pitchCenterY();
  if (Math.abs(ball.y - cy) >= PITCH.goalHalf) return null;
  if (ball.x > PITCH.right + 8) return 'home';
  if (ball.x < PITCH.left - 8) return 'away';
  return null;
}

export function shootBall(world, player) {
  const ball = world.ball;
  const team = player.team === 'home' ? TEAMS.home : TEAMS.away;
  const goalX = team.attackDir === 1 ? PITCH.right : PITCH.left;
  const cy = pitchCenterY();
  const aimY = cy + (world.random() - 0.5) * PITCH.goalHalf * 1.2;
  const dx = goalX - ball.x;
  const dy = aimY - ball.y;
  const d = Math.hypot(dx, dy) || 1;
  ball.vx = (dx / d) * BALL.shotPower;
  ball.vy = (dy / d) * BALL.shotPower;
  ball.lastTouch = player.team;
  world.carrier = null;
  spawnPuff(world, ball.x, ball.y, 7);
}

export function passBall(world, player) {
  const ball = world.ball;
  const mates = (player.team === 'home' ? world.home : world.away).filter((p) => p !== player);
  const team = player.team === 'home' ? TEAMS.home : TEAMS.away;
  let best = null;
  let bestScore = -Infinity;
  for (const m of mates) {
    const ahead = (m.x - player.x) * team.attackDir;
    const d = Math.hypot(m.x - player.x, m.y - player.y);
    const score = ahead * 2 - d * 0.4 + (m.role === 'striker' ? 60 : 0);
    if (score > bestScore) {
      bestScore = score;
      best = m;
    }
  }
  if (!best) return;
  const leadX = best.x + best.vx * 0.25;
  const leadY = best.y + best.vy * 0.25;
  const dx = leadX - ball.x;
  const dy = leadY - ball.y;
  const d = Math.hypot(dx, dy) || 1;
  ball.vx = (dx / d) * BALL.passPower;
  ball.vy = (dy / d) * BALL.passPower;
  ball.lastTouch = player.team;
  world.carrier = null;
  spawnPuff(world, ball.x, ball.y, 4);
}

export function spawnConfetti(world, x, y, count) {
  const colours = ['#ffd94a', '#ffffff', '#2f7fe0', '#e04a3a', '#7ee787', '#ff9de2'];
  for (let i = 0; i < count; i++) {
    world.particles.push({
      kind: 'confetti',
      x: x + (world.random() - 0.5) * 120,
      y: y + (world.random() - 0.5) * 40,
      vx: (world.random() - 0.5) * 260,
      vy: -40 - world.random() * 220,
      rot: world.random() * Math.PI,
      vr: (world.random() - 0.5) * 12,
      colour: colours[Math.floor(world.random() * colours.length)],
      life: 1.4 + world.random() * 0.8,
      size: 4 + world.random() * 5,
    });
  }
}

export function spawnPuff(world, x, y, count) {
  for (let i = 0; i < count; i++) {
    world.particles.push({
      kind: 'puff',
      x,
      y,
      vx: (world.random() - 0.5) * 120,
      vy: (world.random() - 0.5) * 120,
      rot: 0,
      vr: 0,
      colour: '#d8e6c8',
      life: 0.35 + world.random() * 0.25,
      size: 3 + world.random() * 4,
    });
  }
}

function stepParticles(world, dt) {
  for (const pt of world.particles) {
    pt.life -= dt;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.rot += pt.vr * dt;
    if (pt.kind === 'confetti') pt.vy += 420 * dt;
    else {
      pt.vx *= 0.9;
      pt.vy *= 0.9;
    }
  }
  world.particles = world.particles.filter((pt) => pt.life > 0);
}

export function scoreGoal(world, teamKey) {
  const team = teamKey === 'home' ? TEAMS.home : TEAMS.away;
  world.score[teamKey] += 1;
  world.goals.push({ team: teamKey, clock: world.clock });
  world.phase = 'goal';
  world.phaseTime = 0;
  world.banner = `GOAL! ${team.name}`;
  world.bannerTime = MATCH.goalCelebration;
  world.lastEvent = `${team.name} score — ${world.score.home}–${world.score.away}`;
  world.shake = 9;
  const goalX = team.attackDir === 1 ? PITCH.right : PITCH.left;
  spawnConfetti(world, goalX, pitchCenterY(), 90);
  spawnConfetti(world, PITCH.left + pitchWidth() / 2, pitchCenterY(), 40);
}

export function stepWorld(world, input, dt) {
  world.phaseTime += dt;
  if (world.shake > 0) world.shake = Math.max(0, world.shake - dt * 22);
  stepParticles(world, dt);
  if (world.bannerTime > 0) world.bannerTime -= dt;

  if (world.phase === 'kickoff') {
    if (world.phaseTime >= MATCH.kickoffPause) {
      world.phase = world.attract ? 'title' : 'play';
      world.phaseTime = 0;
    }
    return;
  }

  if (world.phase === 'goal') {
    if (world.phaseTime >= MATCH.goalCelebration) {
      if (world.clock <= 0) {
        world.phase = 'fulltime';
        world.phaseTime = 0;
        world.banner = 'FULL TIME';
        world.bannerTime = 0;
      } else {
        const conceded = world.goals[world.goals.length - 1].team === 'home' ? 'away' : 'home';
        resetKickoff(world, conceded);
        if (world.attract) {
          world.phase = 'title';
          world.phaseTime = 0;
        }
      }
    }
    return;
  }

  if (world.phase === 'fulltime') {
    return;
  }

  // Phase 'play' — or 'title' attract mode, which simulates the same way
  // with both teams AI-controlled and the clock held.
  const demo = world.phase === 'title';
  if (!demo) {
    world.clock -= dt;
    if (world.clock <= 0) {
      world.clock = 0;
      world.phase = 'fulltime';
      world.phaseTime = 0;
      world.banner = 'FULL TIME';
      world.bannerTime = 0;
      world.lastEvent = 'The whistle blows — full time at the Harbour Lights Cup';
      return;
    }
  }

  // Active home player follows the input; everyone else is AI-steered
  // by the caller (stepTeams), which runs before this function in main.
  const active = world.home[world.active];
  if (input && active) {
    const mag = Math.hypot(input.moveX, input.moveY);
    if (mag > 0.05) {
      const nx = input.moveX / Math.max(1, mag);
      const ny = input.moveY / Math.max(1, mag);
      active.vx += nx * PLAYER.accel * dt;
      active.vy += ny * PLAYER.accel * dt;
      const sp = Math.hypot(active.vx, active.vy);
      if (sp > PLAYER.runSpeed) {
        active.vx = (active.vx / sp) * PLAYER.runSpeed;
        active.vy = (active.vy / sp) * PLAYER.runSpeed;
      }
      active.faceX = nx;
      active.faceY = ny;
    }
    if (input.shoot && world.carrier === active) shootBall(world, active);
    if (input.pass && world.carrier === active) passBall(world, active);
  }

  for (const p of [...world.home, ...world.away]) movePlayer(p, dt);
  updateCarrier(world);
  if (world.carrier) dribbleBall(world, dt);
  else {
    bounceBall(world, dt);
    deflectBall(world);
  }
  if (world.carrier) trySteal(world);
  const scorer = checkGoal(world);
  if (scorer) scoreGoal(world, scorer);
}

export { steerPlayer, nearestPlayer, rangeRandom };
