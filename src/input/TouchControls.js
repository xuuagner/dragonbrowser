const TOUCH_UI_QUERY = '(pointer: coarse), (max-width: 900px), (max-height: 520px) and (pointer: coarse)';

export function shouldShowTouchUi(win = window) {
  if (win.matchMedia?.(TOUCH_UI_QUERY).matches) return true;
  if ((win.navigator?.maxTouchPoints || 0) > 0 && win.innerWidth <= 1100) return true;
  return win.innerWidth <= 820 || win.innerHeight / Math.max(1, win.innerWidth) >= 1.6;
}

export function bindTouchControls(root, input) {
  const buttons = [...root.querySelectorAll('[data-control]')];
  const active = new Map();

  function apply(control, down) {
    if (control === 'fire') input.touch.fire = down;
    else input.touch[control] = down;
  }

  function setFromEvent(event, down) {
    const button = event.target.closest('[data-control]');
    if (!button || !root.contains(button)) return;
    event.preventDefault();
    const control = button.dataset.control;
    if (down) {
      button.setPointerCapture?.(event.pointerId);
      active.set(event.pointerId, control);
      button.classList.add('is-held');
      apply(control, true);
    } else if (active.get(event.pointerId) === control || !down) {
      active.delete(event.pointerId);
      const stillHeld = [...active.values()].includes(control);
      if (!stillHeld) {
        button.classList.remove('is-held');
        apply(control, false);
      }
    }
  }

  root.addEventListener('pointerdown', (event) => setFromEvent(event, true));
  root.addEventListener('pointerup', (event) => setFromEvent(event, false));
  root.addEventListener('pointercancel', (event) => setFromEvent(event, false));
  root.addEventListener('lostpointercapture', (event) => setFromEvent(event, false));

  return {
    reset() {
      active.clear();
      buttons.forEach((button) => button.classList.remove('is-held'));
      input.touch.up = false;
      input.touch.down = false;
      input.touch.left = false;
      input.touch.right = false;
      input.touch.fire = false;
    },
  };
}

export function layoutTouchControls(root, renderer) {
  const field = renderer.playfield;
  const bottomSpace = renderer.cssHeight - (field.y + field.h);
  const topSpace = field.y;
  root.style.setProperty('--touch-bottom-space', `${Math.max(0, bottomSpace)}px`);
  root.classList.toggle('in-letterbox', bottomSpace >= 132);
  root.classList.toggle('overlay-playfield', bottomSpace < 132);
  root.dataset.topSpace = String(Math.round(topSpace));
}
