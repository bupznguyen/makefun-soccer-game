// Ball physics and player collisions: friction, wall bounces, goal-mouth
// detection, tackles and kicks. Nothing here knows about drawing.

import { BALL, PITCH, PLAYER } from './config.js';

export function clampSpeed(body, max) {
  const speed = Math.hypot(body.vx, body.vy);
  if (speed > max) {
    body.vx = (body.vx / speed) * max;
    body.vy = (body.vy / speed) * max;
  }
}

export function stepBall(ball) {
  ball.x += ball.vx;
  ball.y += ball.vy;
  ball.vx *= BALL.friction;
  ball.vy *= BALL.friction;
  if (Math.hypot(ball.vx, ball.vy) < 0.08) {
    ball.vx = 0;
    ball.vy = 0;
  }
  // The ball rises on a shot and falls back: height is visual only, but it
  // makes a shot read as a shot instead of a fast slide.
  if (ball.z > 0 || ball.vz !== 0) {
    ball.z += ball.vz;
    ball.vz -= 0.55;
    if (ball.z <= 0) {
      ball.z = 0;
      ball.vz = 0;
    }
  }
  clampSpeed(ball, BALL.maxSpeed);
}

export function goalMouthY() {
  const cy = PITCH.y + PITCH.height / 2;
  return { top: cy - PITCH.goalWidth / 2, bottom: cy + PITCH.goalWidth / 2 };
}

// Bounce off the touchlines and the goal lines, except through a goal mouth,
// where the ball flies into the net instead. Returns 'red' | 'blue' | null
// for a goal scored in that team's net (red attacks right, blue left).
export function bounceBallOffBounds(ball) {
  const mouth = goalMouthY();
  const inMouth = ball.y > mouth.top && ball.y < mouth.bottom;
  if (ball.y - BALL.radius < PITCH.y) {
    ball.y = PITCH.y + BALL.radius;
    ball.vy = Math.abs(ball.vy) * 0.7;
  }
  if (ball.y + BALL.radius > PITCH.y + PITCH.height) {
    ball.y = PITCH.y + PITCH.height - BALL.radius;
    ball.vy = -Math.abs(ball.vy) * 0.7;
  }
  if (ball.x - BALL.radius < PITCH.x) {
    if (inMouth) return 'blue'; // ball crossed the left line: blue scored
    ball.x = PITCH.x + BALL.radius;
    ball.vx = Math.abs(ball.vx) * 0.7;
  }
  if (ball.x + BALL.radius > PITCH.x + PITCH.width) {
    if (inMouth) return 'red'; // ball crossed the right line: red scored
    ball.x = PITCH.x + PITCH.width - BALL.radius;
    ball.vx = -Math.abs(ball.vx) * 0.7;
  }
  return null;
}

// Push a player out of the goal posts and the pitch edge, and keep players
// inside the pitch (goalkeepers may step into their own goal mouth).
export function clampPlayerToPitch(player) {
  const r = PLAYER.radius;
  player.x = Math.max(PITCH.x - PITCH.goalDepth + r, Math.min(PITCH.x + PITCH.width + PITCH.goalDepth - r, player.x));
  player.y = Math.max(PITCH.y + r, Math.min(PITCH.y + PITCH.height - r, player.y));
}

export function playersCollide(a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const dist = Math.hypot(dx, dy);
  const min = PLAYER.radius * 2 - 4;
  if (dist === 0 || dist >= min) return;
  const push = (min - dist) / 2;
  const nx = dx / dist;
  const ny = dy / dist;
  a.x -= nx * push;
  a.y -= ny * push;
  b.x += nx * push;
  b.y += ny * push;
}

// A player touching the ball dribbles it: the ball sticks to the player's
// feet and inherits a share of the player's velocity.
export function dribbleBall(player, ball) {
  const dx = ball.x - player.x;
  const dy = ball.y - player.y;
  const dist = Math.hypot(dx, dy);
  const touch = PLAYER.radius + BALL.radius + 2;
  if (dist > touch || ball.z > 14) return false;
  if (dist === 0) return true;
  const nx = dx / dist;
  const ny = dy / dist;
  ball.x = player.x + nx * touch;
  ball.y = player.y + ny * touch;
  ball.vx = player.vx * 0.85;
  ball.vy = player.vy * 0.85;
  return true;
}

export function kickBall(ball, angle, speed, lift) {
  ball.vx = Math.cos(angle) * speed;
  ball.vy = Math.sin(angle) * speed;
  ball.vz = lift;
  ball.z = Math.max(ball.z, 0);
}

export function nearestPlayerToBall(players, ball) {
  let best = null;
  let bestDist = Infinity;
  for (const p of players) {
    const d = Math.hypot(p.x - ball.x, p.y - ball.y);
    if (d < bestDist) {
      bestDist = d;
      best = p;
    }
  }
  return best;
}
