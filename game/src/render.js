// All drawing: bright daylight stadium, striped pitch, goals, crowd stands,
// players with readable kits, the ball, the scoreboard HUD and the banners.
// Nothing here changes the game state; it only paints it.

import { BALL, COLORS, PITCH, PLAYER, TEAMS, VIEW } from './config.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawSkyAndStands(ctx, crowd, excitement, time) {
  // Bright blue sky with soft sun glow.
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  sky.addColorStop(0, '#7ec3f0');
  sky.addColorStop(0.45, '#a8d8f5');
  sky.addColorStop(1, '#cfeefb');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // Sun.
  ctx.fillStyle = 'rgba(255, 244, 180, 0.9)';
  ctx.beginPath();
  ctx.arc(1120, 62, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 244, 180, 0.35)';
  ctx.beginPath();
  ctx.arc(1120, 62, 52, 0, Math.PI * 2);
  ctx.fill();

  // Stands: top and bottom banks with a red roof stripe.
  drawStand(ctx, 0, 96, VIEW.width, 54, crowd, excitement, time, 'top');
  drawStand(ctx, 0, VIEW.height - 92, VIEW.width, 54, crowd, excitement, time, 'bottom');
  // Floodlight masts.
  for (const x of [60, 1220]) {
    ctx.strokeStyle = '#5b6b7a';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(x, 96);
    ctx.lineTo(x, 40);
    ctx.stroke();
    ctx.fillStyle = '#fff8d0';
    ctx.fillRect(x - 22, 26, 44, 16);
  }
}

function drawStand(ctx, x, y, w, h, crowd, excitement, time, side) {
  ctx.fillStyle = COLORS.stand;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = COLORS.standRoof;
  ctx.fillRect(x, side === 'top' ? y : y + h - 8, w, 8);
  // Rows of spectators.
  const rows = 3;
  const cols = 96;
  for (const fan of crowd) {
    const fx = x + 14 + (fan.col / cols) * (w - 28);
    const fy = y + 12 + (fan.row / rows) * (h - 24);
    const jump = excitement * (fan.excited ? 6 : 2) * Math.abs(Math.sin(time * 0.25 + fan.phase));
    ctx.fillStyle = fan.color;
    ctx.beginPath();
    ctx.arc(fx, fy - jump, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Advertising boards between the stands and the pitch.
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x, side === 'top' ? y + h : y - 12, w, 12);
  ctx.fillStyle = '#10233d';
  ctx.font = 'bold 9px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SUNNY STRIKERS  •  PLAY THE BEAUTIFUL GAME  •  SUNNY STRIKERS', w / 2, (side === 'top' ? y + h : y - 12) + 9);
}

export function drawPitch(ctx) {
  // Alternating mowing stripes.
  const stripes = 10;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? COLORS.pitchLight : COLORS.pitchDark;
    ctx.fillRect(PITCH.x + (i * PITCH.width) / stripes, PITCH.y, PITCH.width / stripes + 1, PITCH.height);
  }
  ctx.strokeStyle = COLORS.line;
  ctx.lineWidth = 3;
  // Boundary.
  ctx.strokeRect(PITCH.x, PITCH.y, PITCH.width, PITCH.height);
  // Halfway line and centre circle.
  const midX = PITCH.x + PITCH.width / 2;
  const midY = PITCH.y + PITCH.height / 2;
  ctx.beginPath();
  ctx.moveTo(midX, PITCH.y);
  ctx.lineTo(midX, PITCH.y + PITCH.height);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(midX, midY, 78, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = COLORS.line;
  ctx.beginPath();
  ctx.arc(midX, midY, 5, 0, Math.PI * 2);
  ctx.fill();
  // Penalty boxes and six-yard boxes, both ends.
  for (const side of [0, 1]) {
    const bx = side === 0 ? PITCH.x : PITCH.x + PITCH.width - 150;
    ctx.strokeRect(bx, midY - 130, 150, 260);
    const sx = side === 0 ? PITCH.x : PITCH.x + PITCH.width - 62;
    ctx.strokeRect(sx, midY - 78, 62, 156);
    // Penalty spot.
    ctx.beginPath();
    ctx.arc(side === 0 ? PITCH.x + 104 : PITCH.x + PITCH.width - 104, midY, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  // Corner arcs.
  for (const [cx, cy] of [
    [PITCH.x, PITCH.y],
    [PITCH.x + PITCH.width, PITCH.y],
    [PITCH.x, PITCH.y + PITCH.height],
    [PITCH.x + PITCH.width, PITCH.y + PITCH.height],
  ]) {
    ctx.beginPath();
    ctx.arc(cx, cy, 16, 0, Math.PI * 2);
    ctx.stroke();
  }
}

export function drawGoals(ctx) {
  const midY = PITCH.y + PITCH.height / 2;
  const top = midY - PITCH.goalWidth / 2;
  for (const side of [0, 1]) {
    const gx = side === 0 ? PITCH.x - PITCH.goalDepth : PITCH.x + PITCH.width;
    // Net: white mesh on a light frame.
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillRect(gx, top, PITCH.goalDepth, PITCH.goalWidth);
    ctx.strokeStyle = '#dfe6ea';
    ctx.lineWidth = 1;
    for (let i = 1; i < 5; i++) {
      ctx.beginPath();
      ctx.moveTo(gx, top + (i * PITCH.goalWidth) / 5);
      ctx.lineTo(gx + PITCH.goalDepth, top + (i * PITCH.goalWidth) / 5);
      ctx.stroke();
    }
    for (let i = 1; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(gx + (i * PITCH.goalDepth) / 3, top);
      ctx.lineTo(gx + (i * PITCH.goalDepth) / 3, top + PITCH.goalWidth);
      ctx.stroke();
    }
    // Posts and crossbar.
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 6;
    ctx.strokeRect(gx, top, PITCH.goalDepth, PITCH.goalWidth);
  }
}

function drawPlayerFigure(ctx, player, team, controlled, time) {
  const bob = Math.hypot(player.vx, player.vy) > 0.5 ? Math.sin(time * 0.9 + player.slot * 2) * 2 : 0;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(player.x, player.y + PLAYER.radius * 0.85, PLAYER.radius * 0.95, PLAYER.radius * 0.4, 0, 0, Math.PI * 2);
  ctx.fill();
  // Controlled-player ring.
  if (controlled) {
    ctx.strokeStyle = '#ffd23e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(player.x, player.y, PLAYER.radius + 6, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Body: shirt circle with trim ring and number.
  ctx.fillStyle = team.shirt;
  ctx.beginPath();
  ctx.arc(player.x, player.y + bob * 0.3, PLAYER.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = team.trim;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  // Head, offset toward the run direction so the figure reads in motion.
  const facing = Math.atan2(player.vy, player.vx);
  const moving = Math.hypot(player.vx, player.vy) > 0.5;
  const hx = player.x + (moving ? Math.cos(facing) * 7 : 0);
  const hy = player.y + (moving ? Math.sin(facing) * 7 : 0) - 4;
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath();
  ctx.arc(hx, hy, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#222831';
  ctx.beginPath();
  ctx.arc(hx, hy - 3, 7, Math.PI, 0);
  ctx.fill();
  // Shirt number.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(player.number), player.x, player.y + PLAYER.radius * 0.45 + bob * 0.3);
  // Stamina bar under a tired player.
  if (player.stamina < 45) {
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.fillRect(player.x - 14, player.y + PLAYER.radius + 5, 28, 4);
    ctx.fillStyle = player.stamina < 20 ? '#ff5d5d' : '#ffd23e';
    ctx.fillRect(player.x - 14, player.y + PLAYER.radius + 5, 28 * (player.stamina / 100), 4);
  }
}

export function drawPlayers(ctx, redTeam, blueTeam, controlled, time) {
  for (const p of redTeam) drawPlayerFigure(ctx, p, TEAMS.red, p === controlled, time);
  for (const p of blueTeam) drawPlayerFigure(ctx, p, TEAMS.blue, false, time);
}

export function drawBall(ctx, ball) {
  const lift = ball.z * 1.6;
  const speed = Math.hypot(ball.vx, ball.vy);
  // Motion trail when it travels.
  if (speed > 5) {
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(ball.x - ball.vx * 2.2, ball.y - ball.vy * 2.2);
    ctx.lineTo(ball.x, ball.y);
    ctx.stroke();
  }
  // Shadow stays on the grass; the ball rises above it.
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(ball.x, ball.y + BALL.radius * 0.8, BALL.radius, BALL.radius * 0.45, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.ball;
  ctx.beginPath();
  ctx.arc(ball.x, ball.y - lift, BALL.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#222831';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // Patches so the ball reads at speed.
  ctx.fillStyle = '#222831';
  ctx.beginPath();
  ctx.arc(ball.x - 3, ball.y - lift - 2, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(ball.x + 4, ball.y - lift + 3, 2.2, 0, Math.PI * 2);
  ctx.fill();
}

export function drawConfetti(ctx, particles) {
  for (const p of particles) {
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x, p.y, 9, 6);
  }
}

export function formatClock(secondsLeft) {
  const s = Math.max(0, Math.ceil(secondsLeft));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

export function drawHUD(ctx, state) {
  const { scoreRed, scoreBlue, secondsLeft, phase, controlledStamina } = state;
  // Top bar.
  ctx.fillStyle = COLORS.hud;
  roundRect(ctx, 190, 14, 900, 66, 12);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('RED STRIKERS', 330, 47);
  ctx.fillText('BLUE WAVES', 950, 47);
  // Score chips.
  ctx.fillStyle = TEAMS.red.shirt;
  roundRect(ctx, 470, 26, 62, 42, 8);
  ctx.fill();
  ctx.fillStyle = TEAMS.blue.shirt;
  roundRect(ctx, 748, 26, 62, 42, 8);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText(String(scoreRed), 501, 48);
  ctx.fillText(String(scoreBlue), 779, 48);
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('—', 640, 47);
  // Clock in the middle.
  ctx.fillStyle = COLORS.hudAccent;
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText(phase === 'fulltime' ? 'FULL TIME' : formatClock(secondsLeft), 640, 40);
  ctx.fillStyle = '#9fb4cc';
  ctx.font = '12px sans-serif';
  ctx.fillText(phase === 'fulltime' ? 'MATCH OVER' : '2:00 MATCH  •  FIRST TO 3 WINS', 640, 64);
  // Stamina of the controlled player, bottom-left.
  ctx.fillStyle = 'rgba(16,35,61,0.85)';
  roundRect(ctx, 14, VIEW.height - 34, 262, 22, 8);
  ctx.fill();
  ctx.fillStyle = '#ffd23e';
  ctx.fillRect(20, VIEW.height - 28, 130 * (controlledStamina / 100), 10);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('SPRINT (SHIFT)', 160, VIEW.height - 22);
  // Controls hint, bottom-right.
  ctx.fillStyle = 'rgba(16,35,61,0.85)';
  roundRect(ctx, VIEW.width - 434, VIEW.height - 34, 420, 22, 8);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'right';
  ctx.fillText('WASD / ARROWS move  •  SPACE shoot  •  X pass  •  CLICK aim  •  R restart', VIEW.width - 22, VIEW.height - 22);
}

export function drawBanner(ctx, text, subtext) {
  ctx.fillStyle = 'rgba(16,35,61,0.88)';
  roundRect(ctx, 340, 300, 600, 110, 16);
  ctx.fill();
  ctx.strokeStyle = COLORS.hudAccent;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = COLORS.hudAccent;
  ctx.font = 'bold 54px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 640, 340);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(subtext, 640, 382);
}

export function drawCountdown(ctx, seconds) {
  ctx.fillStyle = 'rgba(16,35,61,0.8)';
  ctx.beginPath();
  ctx.arc(640, 400, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.hudAccent;
  ctx.font = 'bold 56px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(seconds), 640, 402);
}

export function drawFullTime(ctx, scoreRed, scoreBlue) {
  // Bright full-time panel over the pitch; the pitch stays visible around it.
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  roundRect(ctx, 330, 220, 620, 300, 20);
  ctx.fill();
  ctx.strokeStyle = COLORS.hud;
  ctx.lineWidth = 4;
  ctx.stroke();
  const result = scoreRed > scoreBlue ? 'RED STRIKERS WIN!' : scoreBlue > scoreRed ? 'BLUE WAVES WIN!' : 'IT IS A DRAW!';
  ctx.fillStyle = COLORS.hud;
  ctx.font = 'bold 44px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('FULL TIME', 640, 268);
  ctx.fillStyle = scoreRed >= scoreBlue ? TEAMS.red.shirt : TEAMS.blue.shirt;
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText(result, 640, 322);
  ctx.fillStyle = COLORS.hud;
  ctx.font = 'bold 64px sans-serif';
  ctx.fillText(`${scoreRed}  —  ${scoreBlue}`, 640, 392);
  ctx.fillStyle = '#44546a';
  ctx.font = '18px sans-serif';
  ctx.fillText('Press R or click to play again', 640, 458);
  ctx.fillText('Thanks for playing Sunny Strikers!', 640, 488);
}
