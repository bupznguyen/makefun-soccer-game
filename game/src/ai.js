// Blue Waves AI: chase the ball, press the carrier, pass to a free teammate,
// shoot when close, and keep a goalkeeper on the goal line. The red team's
// off-ball players hold a simple formation and support the human.

import { BALL, MATCH, PITCH, PLAYER } from './config.js';
import { kickBall, nearestPlayerToBall } from './physics.js';

export function homePosition(player, teamKey) {
  const midX = PITCH.x + PITCH.width / 2;
  const midY = PITCH.y + PITCH.height / 2;
  const dir = teamKey === 'red' ? 1 : -1;
  const spread = PITCH.width * 0.32;
  const lane = PITCH.height * 0.28;
  switch (player.role) {
    case 'gk':
      return { x: teamKey === 'red' ? PITCH.x + 26 : PITCH.x + PITCH.width - 26, y: midY };
    case 'def':
      return { x: midX - dir * spread, y: midY + (player.slot % 2 === 0 ? -lane : lane) };
    case 'mid':
      return { x: midX - dir * spread * 0.45, y: midY + (player.slot % 2 === 0 ? lane : -lane) };
    default: // 'fwd'
      return { x: midX + dir * spread * 0.35, y: midY + (player.slot % 2 === 0 ? -lane * 0.6 : lane * 0.6) };
  }
}

function moveToward(player, target, speed, dt) {
  const dx = target.x - player.x;
  const dy = target.y - player.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 2) {
    player.vx *= 0.8;
    player.vy *= 0.8;
    return;
  }
  const want = Math.min(speed, dist * 0.2);
  player.vx += ((dx / dist) * want - player.vx) * 0.25;
  player.vy += ((dy / dist) * want - player.vy) * 0.25;
}

function applyVelocity(player, dt) {
  player.x += player.vx * dt;
  player.y += player.vy * dt;
}

// The goalkeeper shuffles along the goal line tracking the ball, and dives
// (a burst of speed) when the ball is close and travelling at the goal.
export function updateGoalkeeper(player, ball, teamKey, dt) {
  const midY = PITCH.y + PITCH.height / 2;
  const gx = teamKey === 'red' ? PITCH.x + 26 : PITCH.x + PITCH.width - 26;
  const trackY = midY + (ball.y - midY) * 0.35;
  const ballComing = teamKey === 'red' ? ball.vx < -4 : ball.vx > 4;
  const close = Math.abs(ball.x - gx) < 260 && Math.abs(ball.y - midY) < 160;
  if (ballComing && close) {
    moveToward(player, { x: ball.x, y: ball.y }, PLAYER.sprintSpeed, dt);
  } else {
    moveToward(player, { x: gx, y: trackY }, PLAYER.speed * 0.8, dt);
  }
  applyVelocity(player, dt);
}

// One AI outfield player: chase the loose ball, press the carrier, or drift
// back to formation when a teammate has it.
export function updateAIPlayer(player, context, dt) {
  const { ball, teamKey, carrier, teamMates } = context;
  const home = homePosition(player, teamKey);
  const hasBall = carrier === player;
  const teamHasBall = carrier && teamMates.includes(carrier);
  if (hasBall) {
    updateBallCarrier(player, context, dt);
    return;
  }
  if (!carrier) {
    const nearest = nearestPlayerToBall(teamMates, ball);
    if (nearest === player) moveToward(player, ball, PLAYER.sprintSpeed, dt);
    else moveToward(player, { x: (home.x + ball.x) / 2, y: (home.y + ball.y) / 2 }, PLAYER.speed, dt);
  } else if (teamHasBall) {
    // Spread out: offer a passing lane ahead of the carrier.
    const dir = teamKey === 'red' ? 1 : -1;
    moveToward(player, { x: home.x + dir * 60, y: home.y }, PLAYER.speed, dt);
  } else {
    // Press: the nearest player hunts the carrier, the rest hold a line.
    const nearest = nearestPlayerToBall(teamMates, carrier);
    if (nearest === player) moveToward(player, carrier, PLAYER.sprintSpeed, dt);
    else moveToward(player, { x: (home.x + carrier.x) / 2, y: (home.y + carrier.y) / 2 }, PLAYER.speed, dt);
  }
  applyVelocity(player, dt);
}

// The carrier dribbles toward the opponent goal, passes when pressed, and
// shoots inside the box.
export function updateBallCarrier(player, context, dt) {
  const { ball, teamKey, teamMates, opponents, onShoot, onPass } = context;
  const goalX = teamKey === 'red' ? PITCH.x + PITCH.width : PITCH.x;
  const goalY = PITCH.y + PITCH.height / 2;
  const distToGoal = Math.hypot(goalX - player.x, goalY - player.y);
  const nearestFoe = nearestPlayerToBall(opponents, player);
  const foeDist = nearestFoe ? Math.hypot(nearestFoe.x - player.x, nearestFoe.y - player.y) : 999;
  if (distToGoal < 230) {
    const angle = Math.atan2(goalY + (player.slot % 2 === 0 ? -34 : 34) - player.y, goalX - player.x);
    onShoot(player, angle);
    return;
  }
  if (foeDist < 55 && Math.random() < 0.06) {
    // Pick the teammate furthest upfield with the clearest lane.
    let best = null;
    let bestScore = -Infinity;
    for (const mate of teamMates) {
      if (mate === player || mate.role === 'gk') continue;
      const upfield = teamKey === 'red' ? mate.x - player.x : player.x - mate.x;
      const foeNear = nearestPlayerToBall(opponents, mate);
      const lane = foeNear ? Math.hypot(foeNear.x - mate.x, foeNear.y - mate.y) : 200;
      const score = upfield + lane;
      if (score > bestScore) {
        bestScore = score;
        best = mate;
      }
    }
    if (best) {
      onPass(player, best);
      return;
    }
  }
  moveToward(player, { x: goalX, y: goalY + (player.y < goalY ? -40 : 40) }, PLAYER.speed, dt);
  applyVelocity(player, dt);
}

// Red off-ball support: drift to formation, but always offer a lane.
export function updateSupportPlayer(player, context, dt) {
  const { teamKey, carrier } = context;
  const home = homePosition(player, teamKey);
  const dir = teamKey === 'red' ? 1 : -1;
  const target = carrier
    ? { x: home.x + dir * 40, y: home.y }
    : { x: (home.x + context.ball.x) / 2, y: (home.y + context.ball.y) / 2 };
  moveToward(player, target, PLAYER.speed, dt);
  applyVelocity(player, dt);
}

export function shootAtGoal(player, ball, angle) {
  kickBall(ball, angle, BALL.shootSpeed, 3.2);
  player.shootCooldown = 30;
}

export function passToMate(player, ball, mate) {
  const angle = Math.atan2(mate.y - player.y, mate.x - player.x);
  kickBall(ball, angle, BALL.passSpeed, 0.6);
  player.shootCooldown = 20;
}

export { MATCH };
