export class UI {
  constructor() {
    this.speedEl = document.getElementById('speed-value');
    this.lapEl = document.getElementById('lap-count');
    this.timeEl = document.getElementById('lap-time');
    this.posEl = document.getElementById('position');
    this.nitroEl = document.getElementById('nitro-fill');
  }

  update(car, totalLaps) {
    this.speedEl.textContent = Math.round(car.getSpeedKmh());
    this.lapEl.textContent = `${Math.min(car.lap, totalLaps)}/${totalLaps}`;
    this.timeEl.textContent = this.formatTime(car.lapTime);
    this.posEl.textContent = `${car.raceProgress}/4`;
    this.nitroEl.style.width = `${car.nitroAvailable}%`;
  }

  formatTime(t) {
    const m = Math.floor(t / 60);
    const s = Math.floor(t % 60);
    const cs = Math.floor((t % 1) * 100);
    return `${m}:${s.toString().padStart(2, '0')}.${cs.toString().padStart(2, '0')}`;
  }
}
