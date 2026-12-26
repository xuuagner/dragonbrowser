function bar(ctx, x, y, w, h, ratio, fill, back = '#1a1014') {
  ctx.fillStyle = back;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = fill;
  ctx.fillRect(x + 2, y + 2, Math.max(0, (w - 4) * ratio), h - 4);
  ctx.strokeStyle = '#c9a15b';
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
}

function label(ctx, text, x, y, color = '#f6e7c1', size = 10) {
  ctx.fillStyle = color;
  ctx.font = `bold ${Math.max(12, size + 2)}px "Courier New", monospace`;
  ctx.fillText(text, x, y);
}

export function drawHud(ctx, game) {
  if (game.screen === 'title') {
    drawTitle(ctx, game);
    return;
  }

  label(ctx, 'HP', 18, 24, '#f6e7c1', 9);
  bar(ctx, 48, 12, 120, 16, game.health.hp / game.health.maxHp, game.health.hp <= 1 ? '#e23b32' : '#d64545');

  label(ctx, 'FIRE', 18, 48, '#f6e7c1', 9);
  const heatColor = game.heat.overheated ? '#e23b32' : game.heat.fuel < 30 ? '#e0a325' : '#ff9a1f';
  bar(ctx, 62, 36, 120, 16, game.heat.fuel / 100, heatColor);
  if (game.heat.overheated) label(ctx, 'COOLING', 190, 48, '#ff6a6a', 8);

  if (game.combo.combo > 1) {
    label(ctx, `COMBO x${game.combo.combo}`, 18, 72, '#ffb347', 10);
  }

  const score = String(Math.floor(game.score)).padStart(5, '0');
  const hi = String(game.hiScore).padStart(5, '0');
  label(ctx, `HI ${hi}`, 700, 24, '#c9a15b', 10);
  label(ctx, score, 860, 24, '#f6e7c1', 10);

  if (game.mode === 'campaign') {
    const stageLabel = game.campaign.phase === 'SHOWDOWN'
      ? `STAGE ${game.campaign.stage} SHOWDOWN`
      : `STAGE ${game.campaign.stage}`;
    label(ctx, stageLabel, 360, 24, '#f6e7c1', 10);
    if (game.campaign.phase === 'SCROLL') {
      bar(ctx, 360, 34, 180, 10, Math.min(1, game.campaign.stageDistance / game.campaign.stageTargetDistance), '#e23b32');
    } else if (game.campaign.phase === 'SHOWDOWN') {
      const foes = game.enemies.filter((enemy) => enemy.type !== 'bird').length;
      label(ctx, `FOES ${foes}`, 430, 48, '#ff7a59', 9);
    }
  } else {
    label(ctx, game.endless.night ? 'NIGHT' : 'DAY', 430, 24, '#f6e7c1', 10);
  }

  if (game.bannerTimer > 0 && game.bannerText) {
    ctx.fillStyle = 'rgba(10, 6, 12, 0.78)';
    ctx.fillRect(180, 86, 600, 32);
    ctx.strokeStyle = '#c9a15b';
    ctx.strokeRect(180, 86, 600, 32);
    ctx.textAlign = 'center';
    label(ctx, game.bannerText, 480, 107, '#ffd27a', 10);
    ctx.textAlign = 'left';
  }

  if (game.paused) {
    overlay(ctx, game, 'PAUSED', 'P / ESC TO RESUME', 'ENTER FOR TITLE');
  } else if (game.screen === 'gameover') {
    overlay(ctx, game, 'DRAGON DOWN', game.deathReason, `SCORE ${Math.floor(game.score)}   ENTER RETRY`);
  } else if (game.screen === 'victory') {
    overlay(ctx, game, 'VICTORY', 'THE REALM IS ROASTED', `SCORE ${Math.floor(game.score)}   ENTER TITLE`);
  }
}

function drawTitle(ctx, game) {
  ctx.fillStyle = 'rgba(8, 5, 10, 0.42)';
  ctx.fillRect(0, 0, game.width, game.height);

  ctx.textAlign = 'center';
  label(ctx, 'DRAGON ROASTER', 480, 150, '#ffb347', 28);
  label(ctx, 'CORE MERGE  ·  v3', 480, 182, '#c9a15b', 12);
  label(ctx, 'ROAST THE REALM. SURVIVE THE SIEGE.', 480, 214, '#f6e7c1', 10);

  const campaignSel = game.titleIndex === 0;
  const endlessSel = game.titleIndex === 1;
  drawMenuButton(ctx, 300, 250, 360, 46, 'CAMPAIGN  —  STAGES & SHOWDOWNS', campaignSel);
  drawMenuButton(ctx, 300, 310, 360, 46, 'ENDLESS  —  CLASSIC ARCADE FLIGHT', endlessSel);

  if (!game.compactTitleHints) {
    ctx.fillStyle = 'rgba(8, 5, 10, 0.82)';
    ctx.fillRect(150, 372, 660, 86);
    ctx.strokeStyle = 'rgba(201, 161, 91, 0.55)';
    ctx.lineWidth = 1;
    ctx.strokeRect(150, 372, 660, 86);

    label(ctx, 'ARROWS / WASD FLY    SPACE / J FIRE    P PAUSE', 480, 394, '#fff6d4', 8);
    label(ctx, 'TOUCH: DRAG / TAP TO MOVE AND FIRE', 480, 418, '#ffe7a3', 8);
    label(ctx, 'ENTER OR TAP A MODE TO BEGIN', 480, 442, '#fff6d4', 8);
  }
  ctx.textAlign = 'left';
}

function drawMenuButton(ctx, x, y, w, h, text, selected) {
  ctx.fillStyle = selected ? 'rgba(120, 32, 22, 0.92)' : 'rgba(16, 10, 16, 0.82)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = selected ? '#ffb347' : '#c9a15b';
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, w, h);
  ctx.textAlign = 'center';
  label(ctx, text, x + w / 2, y + 28, selected ? '#fff3c4' : '#f6e7c1', 9);
}

function overlay(ctx, game, title, line, hint) {
  ctx.fillStyle = 'rgba(8, 5, 10, 0.72)';
  ctx.fillRect(180, 180, 600, 180);
  ctx.strokeStyle = '#c9a15b';
  ctx.lineWidth = 3;
  ctx.strokeRect(180, 180, 600, 180);
  ctx.textAlign = 'center';
  label(ctx, title, 480, 230, '#ffb347', 20);
  label(ctx, line, 480, 270, '#f6e7c1', 10);
  label(ctx, hint, 480, 310, '#ffd27a', 10);
  ctx.textAlign = 'left';
}

export function titleHitTest(x, y) {
  if (x >= 300 && x <= 660 && y >= 250 && y <= 296) return 0;
  if (x >= 300 && x <= 660 && y >= 310 && y <= 356) return 1;
  return -1;
}
