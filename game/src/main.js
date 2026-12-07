// Harbour Lights Cup — entry point: game loop, screens, and the fixed
// screenshot states (?shot=start|play|goal|end&seed=N).
// Shot states run the real simulation synchronously with a fixed seed, so
// every render is reproducible and the screenshots are the game's own code.

import { VIEW } from './config.js';
import { createWorld, startMatch, stepWorld } from './world.js';
import { stepTeams } from './ai.js';
import { attachInput, createInput, pollInput } from './input.js';
import { createAudio, playClick, playGoalCheer, playKick, playWhistle, unlockAudio } from './audio.js';
import { render } from './render.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') || '7') || 7;

const canvas = document.getElementById('game');
canvas.width = VIEW.width;
canvas.height = VIEW.height;
const ctx = canvas.getContext('2d');

const world = createWorld(seed);
world.attract = true;
const input = createInput();
const audio = createAudio();

let prevPhase = world.phase;

function onPhaseChange() {
  if (world.phase === 'goal' && prevPhase !== 'goal') {
    playGoalCheer(audio);
    playWhistle(audio, 1);
  }
  if (world.phase === 'kickoff' && prevPhase !== 'kickoff' && prevPhase !== 'title') {
    playWhistle(audio, 1);
  }
  if (world.phase === 'fulltime' && prevPhase !== 'fulltime') {
    playWhistle(audio, 2);
  }
  prevPhase = world.phase;
}

function switchToNearest(x, y) {
  let best = -1;
  let bestD = 320;
  world.home.forEach((p, i) => {
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  });
  if (best >= 0) world.active = best;
}

function beginMatch() {
  unlockAudio(audio);
  playClick(audio);
  world.attract = false;
  startMatch(world);
}

function restartMatch() {
  unlockAudio(audio);
  playClick(audio);
  world.attract = false;
  startMatch(world);
}

attachInput(input, canvas, {
  cyclePlayer() {
    if (world.phase !== 'play') return;
    world.active = (world.active + 1) % world.home.length;
    playClick(audio);
  },
  clickAt(x, y) {
    unlockAudio(audio);
    if (world.phase === 'title') {
      beginMatch();
      return;
    }
    if (world.phase === 'fulltime') {
      restartMatch();
      return;
    }
    if (world.phase === 'play') {
      switchToNearest(x, y);
      playClick(audio);
    }
  },
});

// ---- fixed screenshot states (synchronous, seeded, no loop) ----

function stepFixed(steps, humanActive) {
  const dt = 1 / 60;
  for (let i = 0; i < steps; i++) {
    if (world.phase === 'play' || world.phase === 'title') stepTeams(world, dt, humanActive);
    stepWorld(world, null, dt);
  }
}

function runShot() {
  // Fill the capture viewport exactly (no letterboxing in screenshots):
  // pin the canvas to the viewport origin, ignoring flex centering.
  document.body.style.display = 'block';
  canvas.style.position = 'absolute';
  canvas.style.left = '0px';
  canvas.style.top = '0px';
  canvas.style.width = `${VIEW.width}px`;
  canvas.style.height = `${VIEW.height}px`;
  const dt = 1 / 60;
  if (shot === 'start') {
    // Title screen over a live attract match, a few seconds in.
    stepFixed(150, false);
  } else if (shot === 'play') {
    // Mid-match action: both sides AI-driven, frozen with the ball near a goal.
    world.attract = false;
    startMatch(world);
    let steps = 0;
    while (steps < 1500) {
      stepTeams(world, dt, false);
      stepWorld(world, null, dt);
      steps++;
      const nearGoal = Math.min(Math.abs(world.ball.x - 64), Math.abs(world.ball.x - 1216)) < 320;
      if (world.phase === 'play' && nearGoal && steps > 240) break;
    }
  } else if (shot === 'goal') {
    // A goal, frozen mid-celebration: confetti in the air, banner up.
    world.attract = false;
    startMatch(world);
    let steps = 0;
    while (steps < 6000 && world.score.home + world.score.away === 0) {
      stepTeams(world, dt, false);
      stepWorld(world, null, dt);
      steps++;
    }
    stepFixed(28, false);
  } else if (shot === 'end') {
    // A whole match played out, frozen on the full-time screen.
    world.attract = false;
    startMatch(world);
    let steps = 0;
    while (world.phase !== 'fulltime' && steps < 9000) {
      stepTeams(world, dt, false);
      stepWorld(world, null, dt);
      steps++;
    }
    stepFixed(30, false);
  }
  render(world, ctx);
  document.title = `Harbour Lights Cup — ${shot}`;
  window.__shotDone = true;
}

// ---- live play loop ----

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const frameInput = pollInput(input);
  if (input.startPressed && world.phase === 'title') beginMatch();
  if (input.restartPressed && world.phase === 'fulltime') restartMatch();
  if (world.phase === 'title' || world.phase === 'play') {
    stepTeams(world, dt, world.phase === 'play');
  }
  const wasCarrier = world.carrier === world.home[world.active];
  stepWorld(world, world.phase === 'play' ? frameInput : null, dt);
  if (world.phase === 'play' && wasCarrier && (frameInput.shoot || frameInput.pass)) playKick(audio);
  onPhaseChange();
  render(world, ctx);
  requestAnimationFrame(frame);
}

if (shot) {
  runShot();
} else {
  document.title = 'Harbour Lights Cup — make.fun';
  requestAnimationFrame(frame);
}
