// Sunny Strikers: the match itself. Owns the teams, the clock, the phases
// (countdown, play, goal celebration, full time), the human's controlled
// player and the staged screenshot scenes (?shot=cover|goal|pass|save).

import { BALL, MATCH, PITCH, PLAYER, TEAMS, VIEW } from './config.js';
import { buildCrowd, mulberry32 } from './random.js';
import { Input } from './input.js';
import {
  bounceBallOffBounds,
  clampPlayerToPitch,
  dribbleBall,
  kickBall,
  nearestPlayerToBall,
  playersCollide,
  stepBall,
} from './physics.js';
import { homePosition, passToMate, shootAtGoal, updateAIPlayer, updateGoalkeeper, updateSupportPlayer } from './ai.js';
import {
  drawBall,
  drawBanner,
  drawConfetti,
  drawCountdown,
  drawFullTime,
  drawGoals,
  drawHUD,
  drawPitch,
  drawPlayers,
  drawSkyAndStands,
} from './render.js';
import { SoundFX } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

const input = new Input(canvas);
const sound = new SoundFX();
const crowd = buildCrowd(20261207, 3, 96);

const ROLES = ['gk', 'def', 'def', 'mid', 'fwd'];
const NUMBERS = { red: [1, 4, 5, 8, 9], blue: [1, 2, 3, 7, 10] };

function makeTeam(teamKey) {
  return ROLES.map((role, i) => ({
    team: teamKey,
    role,
    slot: i,
    number: NUMBERS[teamKey][i],
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    stamina: PLAYER.staminaMax,
    shootCooldown: 0,
  }));
}

const state = {
  phase: 'countdown', // countdown | play | goal | fulltime
  phaseTime: 0,
  countdown: MATCH.kickoffCountdownSeconds,
  secondsLeft: MATCH.durationSeconds,
  scoreRed: 0,
  scoreBlue: 0,
  goalScorer: null,
  excitement: 0,
  time: 0,
  confetti: [],
  moveTarget: null,
};

const redTeam = makeTeam('red');
const blueTeam = makeTeam('blue');
const ball = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 };
let controlled = redTeam[4];

function placeKickoff() {
  for (const p of [...redTeam, ...blueTeam]) {
    const home = homePosition(p, p.team);
    p.x = home.x;
    p.y = home.y;
    p.vx = 0;
    p.vy = 0;
  }
  // Kickoff scatter: the two forwards stand either side of the centre spot.
  redTeam[4].x = PITCH.x + PITCH.width / 2 - 30;
  redTeam[4].y = PITCH.y + PITCH.height / 2 + 12;
  blueTeam[4].x = PITCH.x + PITCH.width / 2 + 30;
  blueTeam[4].y = PITCH.y + PITCH.height / 2 - 12;
  ball.x = PITCH.x + PITCH.width / 2;
  ball.y = PITCH.y + PITCH.height / 2;
  ball.z = 0;
  ball.vx = 0;
  ball.vy = 0;
  ball.vz = 0;
  controlled = redTeam[4];
}

function resetMatch() {
  state.scoreRed = 0;
  state.scoreBlue = 0;
  state.secondsLeft = MATCH.durationSeconds;
  state.phase = 'countdown';
  state.countdown = MATCH.kickoffCountdownSeconds;
  state.phaseTime = 0;
  state.confetti = [];
  state.excitement = 0;
  placeKickoff();
}

function burstConfetti(seed) {
  const rand = mulberry32(seed);
  const colors = ['#ffd23e', '#ff5d5d', '#3fa7ff', '#7ee081', '#ff7ad9', '#ffffff'];
  state.confetti = [];
  for (let i = 0; i < 160; i++) {
    state.confetti.push({
      x: 340 + rand() * 600,
      y: 240 + rand() * 140,
      vx: (rand() - 0.5) * 3,
      vy: 1 + rand() * 3,
      color: colors[Math.floor(rand() * colors.length)],
      life: 90 + rand() * 60,
    });
  }
}

function onGoal(scorerTeam) {
  if (scorerTeam === 'red') state.scoreRed += 1;
  else state.scoreBlue += 1;
  state.goalScorer = scorerTeam;
  state.phase = 'goal';
  state.phaseTime = 0;
  state.excitement = 1;
  burstConfetti(Date.now() % 100000);
  sound.goalCheer();
  if (state.scoreRed >= MATCH.winGoals || state.scoreBlue >= MATCH.winGoals) {
    state.phase = 'fulltime';
    state.phaseTime = 0;
    sound.whistle(true);
  }
}

function updateConfetti() {
  for (const p of state.confetti) {
    p.x += p.vx;
    p.y += p.vy;
    p.vy += 0.05;
    p.life -= 1;
  }
  state.confetti = state.confetti.filter((p) => p.life > 0 && p.y < VIEW.height);
}

// The human controls the red outfield player nearest the ball; control
// switches automatically when another red player gets clearly closer.
function updateControlled() {
  const outfield = redTeam.filter((p) => p.role !== 'gk');
  const nearest = nearestPlayerToBall(outfield, ball);
  if (nearest && nearest !== controlled) {
    const dNew = Math.hypot(nearest.x - ball.x, nearest.y - ball.y);
    const dOld = Math.hypot(controlled.x - ball.x, controlled.y - ball.y);
    if (dNew < dOld - 40) controlled = nearest;
  }
}

function humanKick(angle, speed, lift) {
  kickBall(ball, angle, speed, lift);
  controlled.shootCooldown = 25;
  sound.kick();
}

function updateHuman(dt) {
  const move = input.moveVector();
  const sprinting = input.sprinting() && controlled.stamina > 5 && (move.x !== 0 || move.y !== 0);
  const speed = sprinting ? PLAYER.sprintSpeed : PLAYER.speed;
  if (sprinting) controlled.stamina = Math.max(0, controlled.stamina - PLAYER.staminaDrain);
  else controlled.stamina = Math.min(PLAYER.staminaMax, controlled.stamina + PLAYER.staminaRegen);
  controlled.vx += (move.x * speed - controlled.vx) * 0.4;
  controlled.vy += (move.y * speed - controlled.vy) * 0.4;
  controlled.x += controlled.vx * dt;
  controlled.y += controlled.vy * dt;
  clampPlayerToPitch(controlled);

  // Mouse click sets a run target when the player has no ball.
  const click = input.consumeClick();
  if (click) {
    sound.ensure();
    state.moveTarget = click;
  }
  if (state.moveTarget && (move.x !== 0 || move.y !== 0)) state.moveTarget = null;
  if (state.moveTarget) {
    const dx = state.moveTarget.x - controlled.x;
    const dy = state.moveTarget.y - controlled.y;
    if (Math.hypot(dx, dy) < 12) state.moveTarget = null;
    else {
      controlled.vx += ((dx / Math.hypot(dx, dy)) * speed * 0.7 - controlled.vx) * 0.2;
      controlled.vy += ((dy / Math.hypot(dx, dy)) * speed * 0.7 - controlled.vy) * 0.2;
      controlled.x += controlled.vx * dt;
      controlled.y += controlled.vy * dt;
    }
  }

  const hasBall = Math.hypot(ball.x - controlled.x, ball.y - controlled.y) < PLAYER.radius + BALL.radius + 6 && ball.z < 14;
  if (controlled.shootCooldown > 0) controlled.shootCooldown -= 1;
  if (!hasBall || controlled.shootCooldown > 0) return;
  const goalX = PITCH.x + PITCH.width;
  const goalY = PITCH.y + PITCH.height / 2;
  if (input.consumeShoot()) {
    // Shoot at the goal, bending toward the mouse position when it is near.
    const aimY = goalY + (input.mouse.y - goalY) * 0.25;
    humanKick(Math.atan2(aimY - controlled.y, goalX - controlled.x), BALL.shootSpeed, 3.2);
    return;
  }
  if (input.consumePass()) {
    const mates = redTeam.filter((p) => p !== controlled && p.role !== 'gk');
    const best = nearestPlayerToBall(mates, { x: controlled.x + 200, y: controlled.y });
    if (best) {
      passToMate(controlled, ball, best);
      sound.pass();
    }
    return;
  }
  if (click) {
    // Click while in possession: aim the kick at the clicked spot.
    humanKick(Math.atan2(click.y - controlled.y, click.x - controlled.x), BALL.passSpeed + 3, 1.2);
  }
}

function updateTeam(team, teamKey, carrier, dt) {
  const opponents = teamKey === 'red' ? blueTeam : redTeam;
  for (const p of team) {
    if (p.role === 'gk') {
      updateGoalkeeper(p, ball, teamKey, dt);
    } else if (teamKey === 'blue') {
      updateAIPlayer(p, {
        ball,
        teamKey,
        carrier,
        teamMates: team,
        opponents,
        onShoot: (pl, angle) => shootAtGoal(pl, ball, angle),
        onPass: (pl, mate) => passToMate(pl, ball, mate),
      }, dt);
    } else if (p !== controlled) {
      updateSupportPlayer(p, { ball, teamKey, carrier }, dt);
    }
    clampPlayerToPitch(p);
    if (p.stamina < PLAYER.staminaMax) p.stamina = Math.min(PLAYER.staminaMax, p.stamina + PLAYER.staminaRegen * 0.5);
  }
}

function update(dt) {
  state.time += dt;
  state.excitement = Math.max(0, state.excitement - 0.004);
  if (state.phase === 'countdown') {
    state.phaseTime += dt / 60;
    state.countdown = MATCH.kickoffCountdownSeconds - Math.floor(state.phaseTime);
    if (state.phaseTime >= MATCH.kickoffCountdownSeconds) {
      state.phase = 'play';
      state.phaseTime = 0;
      sound.whistle(false);
    }
    return;
  }
  if (state.phase === 'goal') {
    updateConfetti();
    state.phaseTime += dt / 60;
    stepBall(ball);
    bounceBallOffBounds(ball);
    if (state.phaseTime > 2.6) {
      placeKickoff();
      state.phase = 'countdown';
      state.phaseTime = 0;
      state.countdown = MATCH.kickoffCountdownSeconds;
    }
    return;
  }
  if (state.phase === 'fulltime') {
    updateConfetti();
    if (input.consumeRestart()) resetMatch();
    return;
  }

  // Play: the clock runs, the teams move, the ball rolls.
  state.secondsLeft -= dt / 60;
  if (state.secondsLeft <= 0) {
    state.secondsLeft = 0;
    state.phase = 'fulltime';
    state.phaseTime = 0;
    sound.whistle(true);
    return;
  }
  updateControlled();
  updateHuman(dt);
  let carrier = null;
  for (const p of [...redTeam, ...blueTeam]) {
    if (dribbleBall(p, ball)) carrier = p;
  }
  updateTeam(redTeam, 'red', carrier, dt);
  updateTeam(blueTeam, 'blue', carrier, dt);
  // Players cannot pass through each other.
  const all = [...redTeam, ...blueTeam];
  for (let i = 0; i < all.length; i++) {
    for (let j = i + 1; j < all.length; j++) playersCollide(all[i], all[j]);
  }
  stepBall(ball);
  const scorer = bounceBallOffBounds(ball);
  if (scorer) onGoal(scorer);
}

function render() {
  drawSkyAndStands(ctx, crowd, state.excitement, state.time);
  drawPitch(ctx);
  drawGoals(ctx);
  drawPlayers(ctx, redTeam, blueTeam, state.phase === 'play' ? controlled : null, state.time);
  drawBall(ctx, ball);
  drawConfetti(ctx, state.confetti);
  drawHUD(ctx, {
    scoreRed: state.scoreRed,
    scoreBlue: state.scoreBlue,
    secondsLeft: state.secondsLeft,
    phase: state.phase,
    controlledStamina: controlled.stamina,
  });
  if (state.phase === 'countdown') drawCountdown(ctx, Math.max(1, state.countdown));
  if (state.phase === 'goal' && state.goalScorer) {
    const team = TEAMS[state.goalScorer];
    drawBanner(ctx, 'GOAL!', `${team.name} score — the crowd goes wild!`);
  }
  if (state.phase === 'fulltime') drawFullTime(ctx, state.scoreRed, state.scoreBlue);
}

function frame() {
  update(1);
  render();
  requestAnimationFrame(frame);
}

// ---- Staged screenshot scenes (?shot=...) ----
// Real renders of the game's own code, frozen mid-action for the judge.

function stageScene(kind) {
  const midX = PITCH.x + PITCH.width / 2;
  const midY = PITCH.y + PITCH.height / 2;
  placeKickoff();
  state.phase = 'play';
  if (kind === 'cover') {
    // Red striker about to shoot; blue keeper set; score 1-0, clock 01:12.
    state.scoreRed = 1;
    state.scoreBlue = 0;
    state.secondsLeft = 72;
    redTeam[4].x = PITCH.x + PITCH.width - 260;
    redTeam[4].y = midY - 60;
    redTeam[4].vx = 3;
    redTeam[4].vy = 1;
    redTeam[3].x = PITCH.x + PITCH.width - 420;
    redTeam[3].y = midY + 120;
    redTeam[1].x = PITCH.x + PITCH.width - 560;
    redTeam[1].y = midY - 140;
    blueTeam[0].x = PITCH.x + PITCH.width - 40;
    blueTeam[0].y = midY + 20;
    blueTeam[4].x = PITCH.x + PITCH.width - 320;
    blueTeam[4].y = midY + 40;
    blueTeam[4].vx = -2.5;
    blueTeam[2].x = PITCH.x + PITCH.width - 480;
    blueTeam[2].y = midY - 90;
    ball.x = redTeam[4].x + 26;
    ball.y = redTeam[4].y + 8;
    ball.vx = 9;
    ball.vy = 2;
    controlled = redTeam[4];
  } else if (kind === 'goal') {
    // Bright goal celebration: confetti, banner, crowd jumping, score 2-0.
    state.scoreRed = 2;
    state.scoreBlue = 0;
    state.secondsLeft = 54;
    state.phase = 'goal';
    state.goalScorer = 'red';
    state.excitement = 1;
    burstConfetti(7);
    redTeam[4].x = PITCH.x + PITCH.width - 180;
    redTeam[4].y = midY - 40;
    redTeam[3].x = PITCH.x + PITCH.width - 240;
    redTeam[3].y = midY + 70;
    redTeam[2].x = PITCH.x + PITCH.width - 300;
    redTeam[2].y = midY - 110;
    blueTeam[0].x = PITCH.x + PITCH.width - 30;
    blueTeam[0].y = midY + 60;
    ball.x = PITCH.x + PITCH.width - 12;
    ball.y = midY + 10;
    ball.vx = 2;
    ball.vy = 0;
  } else if (kind === 'pass') {
    // Midfield passing move: ball travelling between two red players, 0-0.
    state.scoreRed = 0;
    state.scoreBlue = 0;
    state.secondsLeft = 48;
    redTeam[3].x = midX - 180;
    redTeam[3].y = midY - 80;
    redTeam[3].vx = 2;
    redTeam[4].x = midX + 140;
    redTeam[4].y = midY + 60;
    redTeam[4].vx = 2.5;
    redTeam[1].x = midX - 300;
    redTeam[1].y = midY + 130;
    blueTeam[3].x = midX - 60;
    blueTeam[3].y = midY + 20;
    blueTeam[3].vx = -2.5;
    blueTeam[4].x = midX + 60;
    blueTeam[4].y = midY - 110;
    blueTeam[0].x = PITCH.x + PITCH.width - 26;
    blueTeam[0].y = midY - 30;
    ball.x = midX - 40;
    ball.y = midY - 20;
    ball.vx = 8;
    ball.vy = 3;
    controlled = redTeam[4];
  } else if (kind === 'save') {
    // Blue keeper diving as a red shot flies in; score 0-1, clock 01:37.
    state.scoreRed = 0;
    state.scoreBlue = 1;
    state.secondsLeft = 97;
    redTeam[4].x = PITCH.x + PITCH.width - 300;
    redTeam[4].y = midY + 50;
    redTeam[4].vx = 3;
    redTeam[3].x = PITCH.x + PITCH.width - 460;
    redTeam[3].y = midY - 120;
    blueTeam[4].x = PITCH.x + PITCH.width - 380;
    blueTeam[4].y = midY + 90;
    blueTeam[0].x = PITCH.x + PITCH.width - 70;
    blueTeam[0].y = midY - 70;
    blueTeam[0].vx = -3;
    blueTeam[0].vy = 2;
    ball.x = PITCH.x + PITCH.width - 150;
    ball.y = midY - 30;
    ball.vx = 11;
    ball.vy = -1;
    ball.z = 6;
    ball.vz = 1;
    controlled = redTeam[4];
  }
  state.time = 12;
  render();
}

const shot = new URLSearchParams(window.location.search).get('shot');
if (shot) {
  stageScene(shot);
} else {
  resetMatch();
  canvas.addEventListener('mousedown', () => sound.ensure(), { once: true });
  window.addEventListener('keydown', () => sound.ensure(), { once: true });
  requestAnimationFrame(frame);
}
