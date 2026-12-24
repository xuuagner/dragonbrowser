import { skyPalette } from './palette.js';
import { drawCow, drawDragon, drawEnemy, drawObstacle, drawProjectile, drawVillager } from './sprites.js';

function fill(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

export function drawWorld(ctx, game, time) {
  const pal = skyPalette(game.timeOfDay);
  const { width, height, groundY } = game;

  const sky = ctx.createLinearGradient(0, 0, 0, groundY);
  sky.addColorStop(0, pal.skyTop);
  sky.addColorStop(0.55, pal.skyMid);
  sky.addColorStop(1, pal.skyHorizon);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);

  const sunX = width - 120;
  const sunY = 70 + game.timeOfDay * 40;
  ctx.fillStyle = pal.sun;
  ctx.beginPath();
  ctx.arc(sunX, sunY, game.timeOfDay > 0.7 ? 16 : 22, 0, Math.PI * 2);
  ctx.fill();

  game.mountains.forEach((mountain) => {
    ctx.fillStyle = pal.mountainFar;
    ctx.beginPath();
    ctx.moveTo(mountain.x, groundY);
    ctx.lineTo(mountain.x + mountain.w * 0.5, groundY - mountain.h);
    ctx.lineTo(mountain.x + mountain.w, groundY);
    ctx.closePath();
    ctx.fill();
    if (mountain.castle) {
      fill(ctx, mountain.x + mountain.w * 0.42, groundY - mountain.h * 0.82 - 18, 22, 24, pal.mountainNear);
      fill(ctx, mountain.x + mountain.w * 0.42, groundY - mountain.h * 0.82 - 24, 5, 6, pal.mountainNear);
      fill(ctx, mountain.x + mountain.w * 0.42 + 16, groundY - mountain.h * 0.82 - 24, 5, 6, pal.mountainNear);
    }
  });

  game.villages.forEach((village) => {
    fill(ctx, village.x, groundY - 28, village.w, 28, pal.village);
    fill(ctx, village.x + 6, groundY - 46, 18, 20, pal.mountainNear);
    fill(ctx, village.x + 4, groundY - 52, 22, 8, pal.mountainNear);
    fill(ctx, village.x + 32, groundY - 42, 20, 16, pal.mountainNear);
    fill(ctx, village.x + 30, groundY - 48, 24, 8, pal.mountainNear);
    fill(ctx, village.x + 12, groundY - 40, 4, 6, '#ffb347');
    fill(ctx, village.x + 38, groundY - 36, 4, 6, '#ffb347');
    if (village.burning) {
      const flicker = 6 + Math.sin(time * 10 + village.x) * 3;
      fill(ctx, village.x + 12, groundY - 40 - flicker, 6, flicker, '#ff7a18');
      fill(ctx, village.x + 34, groundY - 36 - flicker * 0.7, 5, flicker * 0.7, '#ffb347');
    }
  });

  ctx.fillStyle = pal.mountainNear;
  game.clouds.forEach((cloud) => {
    fill(ctx, cloud.x + 8, cloud.y, cloud.w - 16, 8, 'rgba(255,255,255,0.12)');
    fill(ctx, cloud.x, cloud.y + 6, cloud.w, 8, 'rgba(255,255,255,0.1)');
  });

  fill(ctx, 0, groundY, width, height - groundY, pal.ground);
  fill(ctx, 0, groundY, width, 4, pal.groundDark);
  for (let gx = -game.scroll; gx < width; gx += 32) {
    fill(ctx, gx, groundY + 12, 12, 3, pal.groundDark);
    fill(ctx, gx + 16, groundY + 22, 8, 3, pal.groundDark);
  }

  game.groundFires.forEach((fire) => {
    fill(ctx, fire.x, groundY - 3, fire.w, 4, '#c2410c');
    for (let fx = fire.x + 2; fx < fire.x + fire.w - 4; fx += 8) {
      const fh = 5 + Math.sin(time * 18 + fx) * 3;
      fill(ctx, fx, groundY - 3 - fh, 4, fh, '#facc15');
    }
  });

  game.obstacles.forEach((obstacle) => drawObstacle(ctx, obstacle));
  game.targets.forEach((target) => {
    if (target.type === 'cow') drawCow(ctx, target);
    else drawVillager(ctx, target);
  });
  game.enemies.forEach((enemy) => drawEnemy(ctx, enemy, time));
  game.projectiles.forEach((shot) => drawProjectile(ctx, shot));

  game.fireParticles.forEach((particle) => {
    const ratio = particle.life / particle.maxLife;
    const color = ratio > 0.65 ? '#fff3a8' : ratio > 0.35 ? '#ff9a1f' : '#d6281a';
    const size = Math.max(3, Math.round(particle.size * (0.5 + ratio * 0.6)));
    fill(ctx, particle.x - size / 2, particle.y - size / 2, size, size, color);
  });

  game.embers.forEach((ember) => {
    const alpha = Math.max(0, ember.life / ember.maxLife);
    ctx.globalAlpha = alpha;
    fill(ctx, ember.x, ember.y, ember.size, ember.size, alpha > 0.5 ? '#ffd27a' : '#ff6a1a');
    ctx.globalAlpha = 1;
  });

  game.ashParticles.forEach((ash) => {
    fill(ctx, ash.x, ash.y, ash.size, ash.size, ash.color);
  });

  drawDragon(ctx, { ...game.dragon, invuln: game.health.invuln }, game.heat, time);

  ctx.font = 'bold 12px "Courier New", monospace';
  game.floatingTexts.forEach((text) => {
    ctx.globalAlpha = Math.max(0, text.life / text.maxLife);
    ctx.fillStyle = text.color;
    ctx.fillText(text.text, Math.round(text.x), Math.round(text.y));
    ctx.globalAlpha = 1;
  });
}
