import { GROUND_Y, LOGICAL_HEIGHT, LOGICAL_WIDTH } from '../game/constants.js';
import { skyPalette } from './palette.js';

export function computePlayfield(cssWidth, cssHeight) {
  const scale = Math.min(cssWidth / LOGICAL_WIDTH, cssHeight / LOGICAL_HEIGHT);
  const width = LOGICAL_WIDTH * scale;
  const height = LOGICAL_HEIGHT * scale;
  return {
    scale,
    width,
    height,
    offsetX: (cssWidth - width) / 2,
    offsetY: (cssHeight - height) / 2,
  };
}

export function letterboxInsets(cssWidth, cssHeight) {
  const field = computePlayfield(cssWidth, cssHeight);
  return {
    top: field.offsetY,
    bottom: cssHeight - (field.offsetY + field.height),
    left: field.offsetX,
    right: cssWidth - (field.offsetX + field.width),
  };
}

function drawQuietMountains(ctx, cssWidth, groundScreenY, color) {
  const peaks = [
    { x: -0.04, w: 0.22, h: 0.16 },
    { x: 0.12, w: 0.26, h: 0.22 },
    { x: 0.32, w: 0.2, h: 0.14 },
    { x: 0.46, w: 0.28, h: 0.24 },
    { x: 0.68, w: 0.22, h: 0.17 },
    { x: 0.82, w: 0.26, h: 0.21 },
  ];
  ctx.fillStyle = color;
  peaks.forEach((peak) => {
    const x = peak.x * cssWidth;
    const w = peak.w * cssWidth;
    const h = Math.max(28, peak.h * groundScreenY);
    ctx.beginPath();
    ctx.moveTo(x, groundScreenY);
    ctx.lineTo(x + w * 0.5, groundScreenY - h);
    ctx.lineTo(x + w, groundScreenY);
    ctx.closePath();
    ctx.fill();
  });
}

export function drawLetterboxFrame(ctx, cssWidth, cssHeight, timeOfDay) {
  const pal = skyPalette(timeOfDay);
  const field = computePlayfield(cssWidth, cssHeight);
  const skyTopY = Math.max(0, field.offsetY);
  const groundScreenY = field.offsetY + GROUND_Y * field.scale;

  ctx.fillStyle = pal.skyTop;
  ctx.fillRect(0, 0, cssWidth, cssHeight);

  const sky = ctx.createLinearGradient(0, skyTopY, 0, Math.max(groundScreenY, skyTopY + 1));
  sky.addColorStop(0, pal.skyTop);
  sky.addColorStop(0.55, pal.skyMid);
  sky.addColorStop(1, pal.skyHorizon);
  ctx.fillStyle = sky;
  ctx.fillRect(0, skyTopY, cssWidth, Math.max(0, groundScreenY - skyTopY));

  drawQuietMountains(ctx, cssWidth, groundScreenY, pal.mountainFar);

  ctx.fillStyle = pal.ground;
  ctx.fillRect(0, groundScreenY, cssWidth, Math.max(0, cssHeight - groundScreenY));
  ctx.fillStyle = pal.groundDark;
  ctx.fillRect(0, groundScreenY, cssWidth, Math.max(3, 4 * field.scale));
  const speck = Math.max(10, 16 * field.scale);
  for (let gx = 0; gx < cssWidth; gx += speck * 2) {
    ctx.fillRect(gx, groundScreenY + 10 * field.scale, speck * 0.7, Math.max(2, 3 * field.scale));
    ctx.fillRect(gx + speck, groundScreenY + 20 * field.scale, speck * 0.45, Math.max(2, 3 * field.scale));
  }

  ctx.strokeStyle = '#c9a15b';
  ctx.lineWidth = 2;
  ctx.strokeRect(field.offsetX - 1, field.offsetY - 1, field.width + 2, field.height + 2);
  ctx.strokeStyle = 'rgba(255, 210, 122, 0.4)';
  ctx.lineWidth = 1;
  ctx.strokeRect(field.offsetX + 2, field.offsetY + 2, field.width - 4, field.height - 4);
}
