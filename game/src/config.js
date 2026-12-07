// Harbour Lights Cup — configuration: pitch, teams, physics, match rules.
// Every number the game uses lives here so tuning is one file.

export const VIEW = { width: 1280, height: 480 };

export const HUD = { height: 52 };

export const PITCH = {
  left: 64,
  right: 1216,
  top: 92,
  bottom: 464,
  goalHalf: 62,
  goalDepth: 26,
  lineWidth: 3,
};

export const MATCH = {
  seconds: 120,
  kickoffPause: 0.9,
  goalCelebration: 2.2,
  fullTimeHold: 0.0,
};

export const BALL = {
  radius: 7,
  friction: 0.5,
  maxSpeed: 980,
  dribbleOffset: 16,
  dribbleSpeed: 0.82,
  shotPower: 840,
  passPower: 520,
  stealRadius: 20,
};

export const PLAYER = {
  radius: 13,
  runSpeed: 235,
  keeperSpeed: 215,
  accel: 1500,
  tackleCooldown: 0.9,
  switchRadius: 260,
};

export const TEAMS = {
  home: {
    key: 'home',
    name: 'Harbour Blues',
    short: 'HBR',
    colour: '#2f7fe0',
    dark: '#1d5cb0',
    trim: '#ffd94a',
    attackDir: 1,
  },
  away: {
    key: 'away',
    name: 'Sunset Reds',
    short: 'SUN',
    colour: '#e04a3a',
    dark: '#a92e22',
    trim: '#ffffff',
    attackDir: -1,
  },
};

// Starting formation per team, as fractions of the pitch (x from own goal).
// Order: goalkeeper, left back, right back, left wing, striker.
export const FORMATION = [
  { x: 0.05, y: 0.5, role: 'keeper' },
  { x: 0.26, y: 0.24, role: 'defender' },
  { x: 0.26, y: 0.76, role: 'defender' },
  { x: 0.52, y: 0.30, role: 'midfield' },
  { x: 0.55, y: 0.62, role: 'striker' },
];

export const NUMBERS = [1, 2, 3, 7, 9];

export const AI = {
  // Opponent (away) reaction: lower = sharper.
  awayThinkEvery: 0.12,
  awayPressSpeed: 0.97,
  awayShotRange: 300,
  awayPassBias: 0.45,
  // Home teammates (AI-controlled, not the active player).
  homeThinkEvery: 0.15,
  homeSupportSpeed: 0.88,
  keeperLine: 26,
  keeperDiveRange: 150,
  keeperDiveSpeed: 300,
};
