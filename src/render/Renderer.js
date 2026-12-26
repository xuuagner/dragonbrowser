import { LOGICAL_HEIGHT, LOGICAL_WIDTH } from '../game/constants.js';
import { computePlayfield, drawLetterboxFrame } from './framing.js';
import { drawHud } from './hud.js';
import { drawWorld } from './world.js';

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.scale = 1;
    this.offsetX = 0;
    this.offsetY = 0;
    this.cssWidth = 0;
    this.cssHeight = 0;
    this.playfield = { x: 0, y: 0, w: 0, h: 0 };
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.cssWidth = window.innerWidth;
    this.cssHeight = window.innerHeight;
    this.canvas.width = Math.floor(this.cssWidth * dpr);
    this.canvas.height = Math.floor(this.cssHeight * dpr);
    const field = computePlayfield(this.cssWidth, this.cssHeight);
    this.scale = field.scale;
    this.offsetX = field.offsetX;
    this.offsetY = field.offsetY;
    this.playfield = {
      x: field.offsetX,
      y: field.offsetY,
      w: field.width,
      h: field.height,
    };
    this.dpr = dpr;
  }

  screenToLogical(clientX, clientY) {
    return {
      x: (clientX - this.offsetX) / this.scale,
      y: (clientY - this.offsetY) / this.scale,
    };
  }

  render(game, time) {
    const ctx = this.ctx;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    drawLetterboxFrame(ctx, this.cssWidth, this.cssHeight, game.timeOfDay);
    if (game.screen === 'title') {
      ctx.fillStyle = 'rgba(8, 5, 10, 0.42)';
      ctx.fillRect(0, 0, this.cssWidth, this.cssHeight);
    }

    ctx.save();
    ctx.beginPath();
    ctx.rect(this.offsetX, this.offsetY, this.playfield.w, this.playfield.h);
    ctx.clip();
    ctx.setTransform(
      this.dpr * this.scale,
      0,
      0,
      this.dpr * this.scale,
      this.offsetX * this.dpr,
      this.offsetY * this.dpr,
    );
    ctx.imageSmoothingEnabled = false;

    ctx.save();
    if (game.shake > 0) {
      ctx.translate((Math.random() - 0.5) * game.shake, (Math.random() - 0.5) * game.shake);
    }
    drawWorld(ctx, game, time);
    ctx.restore();
    drawHud(ctx, game);
    ctx.restore();

    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    drawLetterboxFrameBorder(ctx, this.cssWidth, this.cssHeight);
  }
}

function drawLetterboxFrameBorder(ctx, cssWidth, cssHeight) {
  const field = computePlayfield(cssWidth, cssHeight);
  ctx.strokeStyle = '#c9a15b';
  ctx.lineWidth = 2;
  ctx.strokeRect(field.offsetX - 1, field.offsetY - 1, field.width + 2, field.height + 2);
}
