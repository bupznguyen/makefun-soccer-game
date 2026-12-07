// Sunny Strikers: configuration for the whole match.
// One place holds every number that shapes the pitch, the teams, the clock
// and the feel of the ball, so tuning never means hunting through the code.

export const VIEW = { width: 1280, height: 800 };

export const PITCH = {
  x: 70,
  y: 150,
  width: 1140,
  height: 560,
  goalDepth: 34,
  goalWidth: 170,
};

export const MATCH = {
  durationSeconds: 120, // a 2:00 match; first to 3 goals also ends it
  winGoals: 3,
  playersPerTeam: 5, // 4 outfield + 1 goalkeeper each side
  kickoffCountdownSeconds: 3,
};

export const BALL = {
  radius: 11,
  friction: 0.985, // per frame at 60 fps
  maxSpeed: 15,
  kickSpeed: 11,
  shootSpeed: 17,
  passSpeed: 10,
};

export const PLAYER = {
  radius: 17,
  speed: 3.1,
  sprintSpeed: 4.6,
  staminaMax: 100,
  staminaDrain: 0.9, // per frame while sprinting
  staminaRegen: 0.35, // per frame while not sprinting
  accel: 0.35,
};

export const TEAMS = {
  red: {
    name: 'RED STRIKERS',
    short: 'RED',
    shirt: '#e5322d',
    shorts: '#ffffff',
    socks: '#e5322d',
    trim: '#ffffff',
    attackX: 1, // attacks the right-hand goal
  },
  blue: {
    name: 'BLUE WAVES',
    short: 'BLU',
    shirt: '#1d6fe0',
    shorts: '#0b2f66',
    socks: '#1d6fe0',
    trim: '#ffd23e',
    attackX: -1, // attacks the left-hand goal
  },
};

export const COLORS = {
  sky: '#8ec9ee',
  stand: '#f2f6f8',
  standRoof: '#ff5d5d',
  pitchLight: '#3fbf5a',
  pitchDark: '#34a94e',
  line: '#ffffff',
  hud: '#10233d',
  hudAccent: '#ffd23e',
  ball: '#ffffff',
  text: '#10233d',
};
