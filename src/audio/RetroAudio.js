/**
 * Procedural Web Audio SFX inherited from both Dragon Roaster prototypes.
 * No external audio assets.
 */
export class RetroAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.lastFireNoiseTime = 0;
  }

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      try {
        this.ctx = new AudioCtx();
      } catch {
        this.ctx = null;
        return;
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    return this.muted;
  }

  playTone(freq, type, duration, vol = 0.08, slideTo = null) {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + duration);
      }
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + duration);
    } catch {
      // Audio can fail in restricted autoplay contexts.
    }
  }

  playFlap() {
    this.playTone(140, 'triangle', 0.09, 0.08, 75);
  }

  playFireBreath() {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (now - this.lastFireNoiseTime < 0.065) return;
    this.lastFireNoiseTime = now;

    try {
      const bufferSize = Math.floor(this.ctx.sampleRate * 0.09);
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i += 1) {
        data[i] = Math.random() * 2 - 1;
      }
      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(280 + Math.random() * 140, now);
      filter.Q.value = 1.4;
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.005, now + 0.09);
      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      noise.start(now);
    } catch {
      this.playTone(130 + Math.random() * 50, 'sawtooth', 0.06, 0.03, 70);
    }
  }

  playRoast(isCow = true) {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'square';
      const baseFreq = isCow ? 523.25 : 659.25;
      osc.frequency.setValueAtTime(baseFreq, now);
      osc.frequency.setValueAtTime(baseFreq * 1.5, now + 0.055);
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.16);
    } catch {
      // ignore
    }
  }

  playMilestone() {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    [587.33, 880].forEach((freq, idx) => {
      try {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(freq, now + idx * 0.09);
        gain.gain.setValueAtTime(0.09, now + idx * 0.09);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.09 + 0.18);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now + idx * 0.09);
        osc.stop(now + idx * 0.09 + 0.18);
      } catch {
        // ignore
      }
    });
  }

  playCrash() {
    this.playTone(160, 'sawtooth', 0.35, 0.18, 38);
  }

  playHit() {
    this.playTone(220, 'square', 0.12, 0.08, 90);
  }

  playShoot() {
    this.playTone(540, 'triangle', 0.07, 0.03, 320);
  }

  playOrb() {
    this.playTone(680, 'sine', 0.12, 0.04, 420);
  }

  playBallista() {
    this.playTone(140, 'square', 0.14, 0.05, 80);
  }

  playShowdown() {
    this.playTone(220, 'sawtooth', 0.25, 0.08, 440);
  }

  playStageClear() {
    this.playTone(440, 'square', 0.12, 0.08, 880);
  }

  playStart() {
    this.playTone(330, 'square', 0.1, 0.07, 660);
  }

  playUi() {
    this.playTone(520, 'square', 0.08, 0.06);
  }
}
