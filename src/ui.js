export class UI {
  constructor() {
    this.speedEl = document.getElementById('speed-value');
    this.lapEl = document.getElementById('lap-count');
    this.timeEl = document.getElementById('lap-time');
    this.posEl = document.getElementById('position');
    this.bestEl = document.getElementById('best-time');
    this.nitroEl = document.getElementById('nitro-fill');
    this.rpmBar = document.getElementById('rpm-bar');
    this.gearBox = document.getElementById('gear-box');
    this.driftEl = document.getElementById('drift-indicator');
    this.countdownEl = document.getElementById('countdown');
    this.minimap = document.getElementById('minimap');
    this.mctx = this.minimap.getContext('2d');
    this.bestTime = Infinity;
  }

  update(car, totalLaps, track, cars, raceTime) {
    this.speedEl.textContent = Math.round(car.getSpeedKmh());
    this.lapEl.textContent = `${Math.min(car.lap, totalLaps)}/${totalLaps}`;
    this.timeEl.textContent = this.formatTime(car.lapTime);
    this.posEl.textContent = `${car.raceProgress}/${cars.length}`;
    this.bestEl.textContent = this.bestTime < Infinity ? this.formatTime(this.bestTime) : '--:--';

    const speedRatio = Math.min(1, Math.abs(car.speed) / car.maxSpeed);
    const rpm = car.nitroActive ? 98 : Math.round(18 + speedRatio * 78 + (Math.abs(car.speed) % 8));
    this.rpmBar.style.setProperty('--rpm', `${Math.min(100, rpm)}%`);
    this.gearBox.textContent = car.speed < -0.5 ? 'R' : Math.min(6, Math.max(1, Math.floor(speedRatio * 5.2) + 1));

    this.nitroEl.style.width = `${car.nitroAvailable}%`;

    if (car.driftAmount > 0.45 && Math.abs(car.speed) > 25) {
      this.driftEl.textContent = 'DRIFT!';
      this.driftEl.classList.add('show');
    } else {
      this.driftEl.classList.remove('show');
    }

    if (track) this.drawMinimap(track, cars, car);
  }

  drawMinimap(track, cars, player) {
    const ctx = this.mctx;
    const w = this.minimap.width, h = this.minimap.height;
    ctx.clearRect(0, 0, w, h);

    // bounds
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (let i = 0; i < track.samples; i += 8) {
      const p = track.samplePoints[i];
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.z < minZ) minZ = p.z;
      if (p.z > maxZ) maxZ = p.z;
    }
    const pad = 14;
    const scale = Math.min((w - pad * 2) / (maxX - minX || 1), (h - pad * 2) / (maxZ - minZ || 1));
    const ox = pad + (w - pad * 2 - (maxX - minX) * scale) / 2;
    const oz = pad + (h - pad * 2 - (maxZ - minZ) * scale) / 2;
    const mapPt = (p) => [ox + (p.x - minX) * scale, oz + (p.z - minZ) * scale];

    // track line
    ctx.beginPath();
    for (let i = 0; i < track.samples; i += 4) {
      const [x, y] = mapPt(track.samplePoints[i]);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 3.2;
    ctx.stroke();

    // cars
    cars.forEach(c => {
      const [x, y] = mapPt(c.mesh.position);
      ctx.beginPath();
      ctx.arc(x, y, c === player ? 4.2 : 3.0, 0, Math.PI * 2);
      ctx.fillStyle = c === player ? '#ff2a2a' : '#00e5ff';
      ctx.fill();
      if (c === player) {
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    });
  }

  showCountdown(text) {
    if (!this.countdownEl) return;
    if (text === null) {
      this.countdownEl.style.display = 'none';
      return;
    }
    this.countdownEl.style.display = 'block';
    this.countdownEl.textContent = text;
    this.countdownEl.style.color = text === 'GO!' ? '#00ff88' : '#ff2a2a';
  }

  formatTime(t) {
    const m = Math.floor(t / 60);
    const s = Math.floor(t % 60);
    const cs = Math.floor((t % 1) * 100);
    return `${m}:${s.toString().padStart(2, '0')}.${cs.toString().padStart(2, '0')}`;
  }
}
