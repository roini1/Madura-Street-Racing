export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.osc = null;
    this.gain = null;
  }

  init() {
    if (this.ctx) return;
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch (e) { /* ignore */ }
  }

  startEngine() {
    if (!this.ctx || this.osc) return;
    this.osc = this.ctx.createOscillator();
    this.gain = this.ctx.createGain();
    this.osc.type = 'sawtooth';
    this.osc.frequency.value = 80;
    this.gain.gain.value = 0.04;
    this.osc.connect(this.gain);
    this.gain.connect(this.ctx.destination);
    this.osc.start();
  }

  updateEngine(speed, maxSpeed) {
    if (!this.osc || !this.ctx) return;
    const rpm = 0.2 + Math.min(1, Math.abs(speed) / maxSpeed) * 0.8;
    this.osc.frequency.setTargetAtTime(80 + rpm * 400, this.ctx.currentTime, 0.05);
    this.gain.gain.setTargetAtTime(0.03 + rpm * 0.04, this.ctx.currentTime, 0.1);
  }

  stopEngine() {
    if (this.osc) {
      try { this.osc.stop(); } catch (e) { /* ignore */ }
      this.osc = null;
    }
  }
}
