import * as THREE from 'three';
import { Car } from './car.js';
import { Track } from './track.js';
import { World } from './world.js';
import { Input } from './input.js';
import { UI } from './ui.js';
import { AudioEngine } from './audio.js';
import { Effects } from './effects.js';
import { PostProcess } from './postprocess.js';

function showFatal(msg, stack) {
  console.error('FATAL:', msg, stack);
  const el = document.getElementById('loading');
  if (el) {
    el.classList.remove('hidden');
    el.style.whiteSpace = 'pre-wrap';
    el.style.fontSize = '12px';
    el.style.padding = '12px';
    el.style.textAlign = 'left';
    el.textContent = `Error: ${msg}\n\n${stack || ''}`;
  }
}

window.addEventListener('error', (e) => showFatal(e.message, e.error?.stack));
window.addEventListener('unhandledrejection', (e) => {
  const r = e.reason;
  showFatal(r?.message || String(r), r?.stack);
});

class Game {
  constructor() {
    const canvas = document.getElementById('game-canvas');
    this.canvas = canvas;

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance'
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(64, window.innerWidth / window.innerHeight, 0.1, 2500);
    this.camera.position.set(0, 8, 16);

    // Inisialisasi satu per satu dengan try/catch agar kelihatan modul mana yang bermasalah
    try {
      this.world = new World(this.scene, this.renderer);
    } catch (e) {
      throw new Error('World init: ' + e.message + '\n' + e.stack);
    }

    try {
      this.track = new Track(this.scene);
    } catch (e) {
      throw new Error('Track init: ' + e.message + '\n' + e.stack);
    }

    try {
      this.effects = new Effects(this.scene);
    } catch (e) {
      throw new Error('Effects init: ' + e.message + '\n' + e.stack);
    }

    this.input = new Input();
    this.ui = new UI();
    this.audio = new AudioEngine();

    this.post = null;
    try {
      this.post = new PostProcess(this.renderer, this.scene, this.camera);
    } catch (err) {
      console.warn('PostProcess gagal, fallback render biasa:', err);
      this.post = null;
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.05;
      this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    }

    this.totalLaps = 3;
    this.cars = [];
    this.player = null;
    this.state = 'menu';
    this.clock = new THREE.Clock();
    this.raceTime = 0;
    this.countdownTimer = 0;
    this.camFov = 64;
    this.camPos = new THREE.Vector3();
    this.camLook = new THREE.Vector3();

    window.addEventListener('resize', () => this.onResize());
    const btnStart = document.getElementById('btn-start');
    if (btnStart) btnStart.addEventListener('click', () => this.startRace());

    try {
      this.setupCars();
    } catch (e) {
      throw new Error('setupCars: ' + e.message + '\n' + e.stack);
    }

    this.animate();
  }

  setupCars() {
    const colors = [0x1e78ff, 0xf2c200, 0x18b85a, 0xe02020];
    for (let i = 0; i < 4; i++) {
      const car = new Car(this.scene, colors[i], i === 3);
      this.cars.push(car);
    }
    this.player = this.cars[3];
    this.resetGrid();
  }

  resetGrid() {
    this.cars.forEach((car, i) => {
      const t = 0.015 - i * 0.0045;
      const idx = Math.floor((((t % 1) + 1) % 1) * this.track.samples);
      const p = this.track.samplePoints[idx];
      const tan = this.track.sampleTangents[idx];
      const nor = this.track.sampleNormals[idx];
      const side = (i % 2 === 0 ? -1 : 1) * 2.2;
      const startPos = p.clone().addScaledVector(nor, side);
      car.resetAt(startPos, tan);
      car.sampleIndex = idx;
      car.currentT = t;
      car._prevT = t;
      car.raceProgress = i + 1;
    });
  }

  startRace() {
    const menu = document.getElementById('menu');
    if (menu) menu.style.display = 'none';
    this.audio.init();
    this.audio.startEngine();
    this.resetGrid();
    this.raceTime = 0;
    this.countdownTimer = 3.6;
    this.state = 'countdown';
    this.camPos.copy(this.player.mesh.position).add(new THREE.Vector3(0, 6, 12));
  }

  onResize() {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    if (this.post) this.post.resize(window.innerWidth, window.innerHeight);
  }

  computeAIInput(car) {
    const targetIdx = (car.sampleIndex + 14) % this.track.samples;
    const target = this.track.samplePoints[targetIdx];
    const toTarget = target.clone().sub(car.mesh.position);
    const forward = new THREE.Vector3(0, 0, -1).applyEuler(car.mesh.rotation);
    const cross = forward.x * toTarget.z - forward.z * toTarget.x;

    let left = false, right = false;
    if (cross > 0.6) left = true;
    else if (cross < -0.6) right = true;

    const tanNow = this.track.sampleTangents[car.sampleIndex];
    const tanAhead = this.track.sampleTangents[(car.sampleIndex + 26) % this.track.samples];
    const dot = tanNow.x * tanAhead.x + tanNow.z * tanAhead.z;
    const sharp = dot < 0.78;

    const speedKmh = car.getSpeedKmh();
    const useNitro = !sharp && speedKmh > 90 && car.nitroAvailable > 35 && Math.random() < 0.04;
    const gas = sharp ? (speedKmh < 60) : true;
    const brake = sharp && speedKmh > 115;

    return { left, right, gas: gas && !brake, brake, nitro: useNitro };
  }

  updateRace(dt) {
    this.raceTime += dt;

    this.player.update(dt, this.input, this.effects);
    this.track.clampToTrack(this.player);
    this.player.lapTime += dt;

    for (const car of this.cars) {
      if (car === this.player) continue;
      const aiInput = this.computeAIInput(car);
      car.update(dt, aiInput, this.effects);
      this.track.clampToTrack(car);
      car.lapTime += dt;
    }

    for (const car of this.cars) {
      const prevT = car._prevT;
      if (prevT > 0.88 && car.currentT < 0.12) {
        car.lap++;
        if (car === this.player) {
          if (car.lapTime < this.ui.bestTime) this.ui.bestTime = car.lapTime;
        }
        car.lapTime = 0;
        if (car.lap > this.totalLaps) car.finished = true;
      }
      car._prevT = car.currentT;
    }

    const sorted = [...this.cars].sort((a, b) => {
      if (a.finished && !b.finished) return -1;
      if (b.finished && !a.finished) return 1;
      return (b.lap + b.currentT) - (a.lap + a.currentT);
    });
    sorted.forEach((c, i) => { c.raceProgress = i + 1; });

    const carPos = this.player.mesh.position;
    const back = new THREE.Vector3(0, 0, 1).applyEuler(this.player.mesh.rotation);
    const desiredPos = carPos.clone().addScaledVector(back, 8.2).add(new THREE.Vector3(0, 3.6, 0));
    this.camPos.lerp(desiredPos, 1 - Math.exp(-6.5 * dt));
    this.camera.position.copy(this.camPos);

    const lookAhead = carPos.clone().addScaledVector(this.player.forward, 5.5).add(new THREE.Vector3(0, 1.3, 0));
    this.camLook.lerp(lookAhead, 1 - Math.exp(-9 * dt));
    this.camera.lookAt(this.camLook);

    const targetFov = this.player.nitroActive ? 76 : (64 + Math.min(5, this.player.getSpeedKmh() / 45));
    this.camFov += (targetFov - this.camFov) * Math.min(1, dt * 5);
    this.camera.fov = this.camFov;
    this.camera.updateProjectionMatrix();

    this.world.update(dt, carPos);
    this.effects.update(dt);
    this.audio.updateEngine(this.player.speed, this.player.maxSpeed);
    this.ui.update(this.player, this.totalLaps, this.track, this.cars, this.raceTime);

    if (this.player.finished && this.state === 'racing') {
      this.state = 'finished';
      setTimeout(() => this.showFinish(), 600);
    }
  }

  showFinish() {
    const menu = document.getElementById('menu');
    if (!menu) return;
    menu.style.display = 'flex';
    const h1 = menu.querySelector('h1');
    const p = menu.querySelector('p');
    const btn = document.getElementById('btn-start');
    if (h1) h1.textContent = 'RACE SELESAI!';
    if (p) {
      p.textContent =
        `Posisi: ${this.player.raceProgress}/4 • Total: ${this.ui.formatTime(this.raceTime)} • Best Lap: ${this.ui.bestTime < Infinity ? this.ui.formatTime(this.ui.bestTime) : '-'}`;
    }
    if (btn) btn.textContent = 'MAIN LAGI';
  }

  updateCountdown(dt) {
    this.countdownTimer -= dt;
    if (this.countdownTimer > 3.0) this.ui.showCountdown('3');
    else if (this.countdownTimer > 2.0) this.ui.showCountdown('2');
    else if (this.countdownTimer > 1.0) this.ui.showCountdown('1');
    else if (this.countdownTimer > 0) this.ui.showCountdown('GO!');
    else {
      this.ui.showCountdown(null);
      this.state = 'racing';
    }

    const carPos = this.player.mesh.position;
    const back = new THREE.Vector3(0, 0, 1).applyEuler(this.player.mesh.rotation);
    const desired = carPos.clone().addScaledVector(back, 8.5).add(new THREE.Vector3(0, 3.4, 0));
    this.camPos.lerp(desired, 1 - Math.exp(-5 * dt));
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(carPos.x, carPos.y + 1.2, carPos.z);
    this.world.update(dt, carPos);
    this.effects.update(dt);
  }

  animate() {
    requestAnimationFrame(() => this.animate());
    const dt = Math.min(this.clock.getDelta(), 0.05);

    try {
      if (this.state === 'countdown') this.updateCountdown(dt);
      else if (this.state === 'racing') this.updateRace(dt);
      else {
        this.world.update(dt, this.player.mesh.position);
        this.effects.update(dt);
      }

      if (this.post) this.post.render(dt);
      else this.renderer.render(this.scene, this.camera);
    } catch (err) {
      console.error('Loop error:', err);
      showFatal(err.message, err.stack);
    }
  }
}

function boot() {
  try {
    const loading = document.getElementById('loading');
    if (loading) loading.classList.add('hidden');
    new Game();
  } catch (e) {
    console.error(e);
    showFatal(e.message, e.stack);
  }
}

if (document.readyState === 'loading') {
  window.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}
