import { RetroAudio } from './audio/RetroAudio.js';
import { Game } from './game/Game.js';
import { LOGICAL_HEIGHT, LOGICAL_WIDTH } from './game/constants.js';
import { Input } from './input/Input.js';
import { bindTouchControls, layoutTouchControls, shouldShowTouchUi } from './input/TouchControls.js';
import { Renderer } from './render/Renderer.js';
import { titleHitTest } from './render/hud.js';

const canvas = document.getElementById('gameCanvas');
const muteBtn = document.getElementById('mute-btn');
const touchControls = document.getElementById('touch-controls');
const titleHelp = document.getElementById('title-help');
const audio = new RetroAudio();
const renderer = new Renderer(canvas);
const input = new Input();
const touchBinder = bindTouchControls(touchControls, input);
const game = new Game({
  width: LOGICAL_WIDTH,
  height: LOGICAL_HEIGHT,
  viewportWidth: window.innerWidth,
  audio,
});

function loadHiScore() {
  try {
    return Number(localStorage.getItem('dragonRoasterV3Hi') || 0);
  } catch {
    return 0;
  }
}

function saveHiScore(value) {
  try {
    localStorage.setItem('dragonRoasterV3Hi', String(value));
  } catch {
    // Ignore storage restrictions.
  }
}

game.setHiScore(loadHiScore());

function syncMuteLabel() {
  muteBtn.textContent = audio.muted ? 'SFX: OFF' : 'SFX: ON';
}

function startMode(mode) {
  audio.init();
  game.viewportWidth = window.innerWidth;
  game.start(mode);
  syncTouchUi();
}

function syncTouchUi() {
  const touchUi = shouldShowTouchUi();
  const show = touchUi && game.screen === 'playing' && !game.paused;
  touchControls.hidden = !show;
  const compactTitle = touchUi && renderer.scale < 0.62;
  game.compactTitleHints = compactTitle;
  titleHelp.hidden = !(compactTitle && game.screen === 'title');
  document.body.classList.toggle('touch-ui', touchUi);
  if (!show) touchBinder.reset();
  if (show) layoutTouchControls(touchControls, renderer);
}

function handleTitleConfirm() {
  startMode(game.titleIndex === 0 ? 'campaign' : 'endless');
}

window.addEventListener('resize', () => {
  renderer.resize();
  game.viewportWidth = window.innerWidth;
  syncTouchUi();
});

window.addEventListener('keydown', (event) => {
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) {
    event.preventDefault();
  }
  if (event.repeat) {
    input.setKey(event.code, true);
    return;
  }

  if (event.code === 'KeyM') {
    input.mutePressed = true;
    return;
  }
  if (event.code === 'KeyP' || event.code === 'Escape') {
    input.pausePressed = true;
    return;
  }
  if (event.code === 'Enter' || event.code === 'Space') {
    input.confirmPressed = true;
  }
  if (game.screen === 'title') {
    if (event.code === 'ArrowUp' || event.code === 'KeyW' || event.code === 'ArrowLeft' || event.code === 'KeyA') {
      input.titleDelta = -1;
    }
    if (event.code === 'ArrowDown' || event.code === 'KeyS' || event.code === 'ArrowRight' || event.code === 'KeyD') {
      input.titleDelta = 1;
    }
    if (event.code === 'Digit1') {
      game.titleIndex = 0;
      input.confirmPressed = true;
    }
    if (event.code === 'Digit2') {
      game.titleIndex = 1;
      input.confirmPressed = true;
    }
  }

  input.setKey(event.code, true);
});

window.addEventListener('keyup', (event) => {
  input.setKey(event.code, false);
});

function pointerLogical(event) {
  return renderer.screenToLogical(event.clientX, event.clientY);
}

canvas.addEventListener('pointerdown', (event) => {
  event.preventDefault();
  audio.init();
  canvas.setPointerCapture?.(event.pointerId);
  const pos = pointerLogical(event);
  input.pointer.active = true;
  input.pointer.x = pos.x;
  input.pointer.y = pos.y;
  input.pointer.lastY = pos.y;

  if (game.screen === 'title') {
    const hit = titleHitTest(pos.x, pos.y);
    if (hit >= 0) {
      game.titleIndex = hit;
      handleTitleConfirm();
    }
    return;
  }

  if (game.screen === 'gameover') {
    startMode(game.mode === 'endless' ? 'endless' : 'campaign');
    return;
  }
  if (game.screen === 'victory') {
    game.returnToTitle();
    return;
  }
  if (game.paused) return;

  input.pointer.dragging = true;
  input.state.fire = true;
  syncTouchUi();
});

canvas.addEventListener('pointermove', (event) => {
  if (!input.pointer.dragging || game.screen !== 'playing' || game.paused) return;
  const pos = pointerLogical(event);
  const dy = pos.y - input.pointer.lastY;
  game.dragon.y = Math.max(game.dragon.minY, Math.min(game.dragon.maxY, game.dragon.y + dy * 1.15));
  input.pointer.lastY = pos.y;
  input.pointer.x = pos.x;
  if (pos.x < game.dragon.x + game.dragon.w / 2 - 18) {
    input.state.left = true;
    input.state.right = false;
  } else if (pos.x > game.dragon.x + game.dragon.w / 2 + 18) {
    input.state.right = true;
    input.state.left = false;
  } else {
    input.state.left = false;
    input.state.right = false;
  }
});

function endPointer() {
  input.pointer.active = false;
  input.pointer.dragging = false;
  input.state.fire = false;
  input.state.left = false;
  input.state.right = false;
}

canvas.addEventListener('pointerup', endPointer);
canvas.addEventListener('pointercancel', endPointer);

muteBtn.addEventListener('click', () => {
  audio.init();
  audio.toggleMute();
  syncMuteLabel();
  audio.playUi();
});

let last = 0;
function loop(timestamp) {
  if (!last) last = timestamp;
  const dt = Math.min(0.05, (timestamp - last) / 1000);
  last = timestamp;

  const pulses = input.consumePulses();
  if (pulses.mute) {
    audio.init();
    audio.toggleMute();
    syncMuteLabel();
  }

  if (game.screen === 'title') {
    if (pulses.titleDelta) {
      game.titleIndex = (game.titleIndex + pulses.titleDelta + 2) % 2;
      audio.playUi();
    }
    if (pulses.confirm) handleTitleConfirm();
  } else if (game.screen === 'playing') {
    if (pulses.pause) {
      game.togglePause();
      syncTouchUi();
    }
    if (game.paused && pulses.confirm) {
      game.returnToTitle();
      syncTouchUi();
    }
  } else if (game.screen === 'gameover' && pulses.confirm) {
    startMode(game.mode === 'endless' ? 'endless' : 'campaign');
  } else if (game.screen === 'victory' && pulses.confirm) {
    game.returnToTitle();
    syncTouchUi();
  }

  game.update(dt, input.mergedState());
  syncTouchUi();
  if (game.hiScore > loadHiScore()) saveHiScore(game.hiScore);
  renderer.render(game, timestamp / 1000);
  requestAnimationFrame(loop);
}

renderer.resize();
syncMuteLabel();
syncTouchUi();
requestAnimationFrame(loop);

window.__DRAGON_ROASTER_V3__ = {
  game,
  startCampaign: () => startMode('campaign'),
  startEndless: () => startMode('endless'),
  skipToShowdown: () => game.debugSkipToShowdown(),
  holdFire: (on) => {
    input.state.fire = Boolean(on);
  },
  snapshot: () => game.snapshot(),
};
