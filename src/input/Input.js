export class Input {
  constructor() {
    this.state = {
      up: false,
      down: false,
      left: false,
      right: false,
      fire: false,
    };
    this.touch = {
      up: false,
      down: false,
      left: false,
      right: false,
      fire: false,
    };
    this.pausePressed = false;
    this.confirmPressed = false;
    this.mutePressed = false;
    this.titleDelta = 0;
    this.pointer = {
      active: false,
      dragging: false,
      x: 0,
      y: 0,
      lastY: 0,
    };
  }

  consumePulses() {
    const pulses = {
      pause: this.pausePressed,
      confirm: this.confirmPressed,
      mute: this.mutePressed,
      titleDelta: this.titleDelta,
    };
    this.pausePressed = false;
    this.confirmPressed = false;
    this.mutePressed = false;
    this.titleDelta = 0;
    return pulses;
  }

  mergedState() {
    return {
      up: this.state.up || this.touch.up,
      down: this.state.down || this.touch.down,
      left: this.state.left || this.touch.left,
      right: this.state.right || this.touch.right,
      fire: this.state.fire || this.touch.fire,
    };
  }

  setKey(code, down) {
    if (code === 'ArrowUp' || code === 'KeyW') this.state.up = down;
    if (code === 'ArrowDown' || code === 'KeyS') this.state.down = down;
    if (code === 'ArrowLeft' || code === 'KeyA') this.state.left = down;
    if (code === 'ArrowRight' || code === 'KeyD') this.state.right = down;
    if (code === 'Space' || code === 'KeyJ') this.state.fire = down;
  }
}
