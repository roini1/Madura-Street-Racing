import * as THREE from 'three';
import { Car } from './car.js';
import { Track } from './track.js';
import { World } from './world.js';
import { Input } from './input.js';
import { UI } from './ui.js';
import { AudioEngine } from './audio.js';

class Game {
  constructor() {
    this.canvas = document.getElementById('game-canvas');
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = false;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.1, 2000);
    this.camera.position.set(0, 10, 15);

    this.world = new World(this.scene);
    this.track = new Track(this.scene);
    this.input = new Input();
    this.ui = new UI();
    this.audio = new AudioEngine();

    this.totalLaps = 3;
    this.cars = [];
    this.player = null;
    this.state = 'menu';
    this.clock = new THREE.Clock();
    this.raceTime = 0;

    window.addEventListener('resize', () => this.onResize());
    document.getElementById('btn-start').addEventListener('click', () => this.startRace());

    this.setupCars();
    this.animate();
  }

  setupCars() {
    const colors = [0x2a9dff, 0xffdd00, 0x00cc44, 0xff2a2a];
    for (let i = 0; i < 4; i++) {
      const car = new Car(this.scene, colors[i], i === 3);
      this.cars.push(car);
    }
    this.player = this.cars[3];
    this.resetCars();
  }

  resetCars() {
    this.cars.forEach((car, i) => {
      const t = 0.025 - i * 0.005;
      const p = this.track.curve.getPointAt(t);
      const tangent = this.track.curve.getTangentAt(t);
      car.mesh.position.copy(p);
      car.mesh.position.y = 0;
      car.mesh.rotation.y = Math.atan2(-tangent.x, -tangent.z);
      car.mesh.rotation.z = 0;
      car.speed = 0;
      car.lap = 1;
      car.lapTime = 0;
      car.currentT = t;
      car.raceProgress = i + 1;
      car.finished = false;
      car.nitroAvailable = 100;
      car._prevT = t;
    });
  }

  startRace() {
    document.getElementById('menu').style.display = 'none';
    this.audio.init();
    this.audio.startEngine();
    this.state = 'racing';
    this.raceTime = 0;
    this.resetCars();
  }

  onResize() {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }

  updateRace(dt) {
    this.raceTime += dt;

    this.player.update(dt, this.input);
    this.track.clampToTrack(this.player);
    this.player.lapTime += dt;

    this.cars.forEach(car => {
      if (car === this.player) return;
      const aiInput = this.computeAIInput(car);
      car.update(dt, aiInput);
      this.track.clampToTrack(car);
      car.lapTime += dt;
    });

    this.cars.forEach(car => {
      const prevT = car._prevT;
      if (prevT > 0.9 && car.currentT < 0.1) {
        car.lap++;
        car.lapTime = 0;
        if (car.lap > this.totalLaps) car.finished = true;
      }
      car._prevT = car.currentT;
    });

    const carPos = this.player.mesh.position;
    const camOffset = new THREE.Vector3(0, 6, 12).applyEuler(this.player.mesh.rotation);
    const targetPos = carPos.clone().add(camOffset);
    this.camera.position.lerp(targetPos, 1 - Math.exp(-5 * dt));
    this.camera.lookAt(carPos.x, carPos.y + 2, carPos.z);

    this.audio.updateEngine(this.player.speed, this.player.maxSpeed);
    this.ui.update(this.player, this.totalLaps);

    const sorted = [...this.cars].sort((a, b) => {
      if (a.finished && !b.finished) return -1;
      if (b.finished && !a.finished) return 1;
      return (b.lap + b.currentT) - (a.lap + a.currentT);
    });
    sorted.forEach((c, i) => c.raceProgress = i + 1);

    if (this.player.finished && this.state === 'racing') {
      this.state = 'finished';
      setTimeout(() => this.showFinish(), 500);
    }
  }

  computeAIInput(car) {
    const lookAhead = 0.02;
    const targetT = (car.currentT + lookAhead) % 1;
    const target = this.track.curve.getPointAt(targetT);
    const toTarget = target.clone().sub(car.mesh.position);
    const carForward = new THREE.Vector3(0, 0, -1).applyEuler(car.mesh.rotation);
    const cross = carForward.x * toTarget.z - carForward.z * toTarget.x;
    const steer = Math.max(-1, Math.min(1, cross * 2));

    const currentTangent = this.track.curve.getTangentAt(car.currentT);
    const nextTangent = this.track.curve.getTangentAt(targetT);
    const sharp = currentTangent.dot(nextTangent) < 0.95;

    return {
      steer,
      throttle: sharp ? -0.5 : 1,
      nitro: false
    };
  }

  showFinish() {
    const menu = document.getElementById('menu');
    menu.style.display = 'flex';
    menu.querySelector('h1').textContent = 'RACE SELESAI!';
    menu.querySelector('p').textContent = `Posisi: ${this.player.raceProgress}/4 | Waktu: ${this.ui.formatTime(this.raceTime)}`;
    document.getElementById('btn-start').textContent = 'MAIN LAGI';
  }

  animate() {
    requestAnimationFrame(() => this.animate());
    const dt = Math.min(this.clock.getDelta(), 0.1);
    if (this.state === 'racing') this.updateRace(dt);
    this.renderer.render(this.scene, this.camera);
  }
}

window.addEventListener('load', () => {
  try {
    document.getElementById('loading').classList.add('hidden');
    new Game();
  } catch (e) {
    console.error(e);
    document.getElementById('loading').textContent = 'Error: ' + e.message;
  }
});
