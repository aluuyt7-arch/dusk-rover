export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.engineOsc = null;
    this.engineGain = null;
    this.initialized = false;
  }

  unlock() {
    if (this.initialized) {
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.engineOsc = this.ctx.createOscillator();
    this.engineGain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();

    this.engineOsc.type = 'sawtooth';
    this.engineOsc.frequency.value = 46;
    filter.type = 'lowpass';
    filter.frequency.value = 260;

    this.engineGain.gain.value = 0.0001;

    this.engineOsc.connect(filter);
    filter.connect(this.engineGain);
    this.engineGain.connect(this.ctx.destination);
    this.engineOsc.start();
    this.initialized = true;
  }

  toggle() {
    this.enabled = !this.enabled;
    if (!this.enabled && this.engineGain && this.ctx) {
      this.engineGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.05);
    }
    return this.enabled;
  }

  updateEngine(speedRatio, throttleActive) {
    if (!this.enabled || !this.initialized || !this.ctx) return;
    const now = this.ctx.currentTime;
    const targetFreq = 44 + Math.min(1, speedRatio) * 95 + (throttleActive ? 24 : 0);
    const targetGain = throttleActive ? 0.065 : 0.022;
    this.engineOsc.frequency.setTargetAtTime(targetFreq, now, 0.06);
    this.engineGain.gain.setTargetAtTime(targetGain, now, 0.08);
  }

  playTone(freqStart, freqEnd, duration, type = 'triangle', volume = 0.12) {
    if (!this.enabled || !this.initialized || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(freqEnd, now + duration);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  playCrash() {
    this.playTone(150, 38, 0.32, 'sawtooth', 0.16);
  }

  playWin() {
    this.playTone(320, 640, 0.18, 'triangle', 0.14);
    setTimeout(() => this.playTone(480, 960, 0.28, 'triangle', 0.14), 120);
  }
}
