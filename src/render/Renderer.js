import { LOGICAL_HEIGHT, LOGICAL_WIDTH } from '../game/constants.js';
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
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.cssWidth = window.innerWidth;
    this.cssHeight = window.innerHeight;
    this.canvas.width = Math.floor(this.cssWidth * dpr);
    this.canvas.height = Math.floor(this.cssHeight * dpr);
    this.scale = Math.min(this.cssWidth / LOGICAL_WIDTH, this.cssHeight / LOGICAL_HEIGHT);
    this.offsetX = (this.cssWidth - LOGICAL_WIDTH * this.scale) / 2;
    this.offsetY = (this.cssHeight - LOGICAL_HEIGHT * this.scale) / 2;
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
    ctx.fillStyle = '#07060a';
    ctx.fillRect(0, 0, this.cssWidth, this.cssHeight);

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
  }
}
