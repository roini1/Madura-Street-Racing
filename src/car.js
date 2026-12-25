import * as THREE from 'three';

export class Car {
  constructor(scene, color = 0xff2a2a, isPlayer = false) {
    this.isPlayer = isPlayer;
    this.speed = 0;
    this.maxSpeed = 58;
    this.accel = 22;
    this.brakePower = 42;
    this.turnSpeed = 2.1;
    this.nitroAvailable = 100;
    this.nitroActive = false;
    this.lap = 1;
    this.lapTime = 0;
    this.totalTime = 0;
    this.currentT = 0;
    this.raceProgress = 1;
    this.finished = false;
    this.sampleIndex = 0;
    this.steerVisual = 0;
    this.driftAmount = 0;
    this.braking = false;
    this.smokeTimer = 0;

    this.mesh = new THREE.Group();
    this.bodyGroup = new THREE.Group();
    this.mesh.add(this.bodyGroup);

    this.paintMat = new THREE.MeshPhysicalMaterial({
      color,
      metalness: 0.75,
      roughness: 0.22,
      clearcoat: 1.0,
      clearcoatRoughness: 0.12,
      envMapIntensity: 1.5
    });
    this.darkMat = new THREE.MeshStandardMaterial({ color: 0x14161c, metalness: 0.7, roughness: 0.35 });
    this.glassMat = new THREE.MeshPhysicalMaterial({ color: 0x090d14, metalness: 0.9, roughness: 0.08, transparent: true, opacity: 0.88 });
    this.chromeMat = new THREE.MeshStandardMaterial({ color: 0xd8dde6, metalness: 0.95, roughness: 0.18 });
    this.rubberMat = new THREE.MeshStandardMaterial({ color: 0x0c0c0e, roughness: 0.92 });

    this.buildDetailedCar();
    scene.add(this.mesh);

    this.forward = new THREE.Vector3(0, 0, -1);
    this._prevT = 0;
  }

  buildDetailedCar() {
    const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      m.rotation.set(rx, ry, rz);
      m.castShadow = true;
      m.receiveShadow = true;
      this.bodyGroup.add(m);
      return m;
    };

    // chassis bawah
    add(new THREE.BoxGeometry(1.86, 0.42, 4.35), this.paintMat, 0, 0.52, 0);

    // hood miring aerodinamis
    const hood = add(new THREE.BoxGeometry(1.74, 0.24, 1.45), this.paintMat, 0, 0.78, -1.35, 0.09, 0, 0);
    hood.scale.z = 1.05;

    // bumper depan & splitter
    add(new THREE.BoxGeometry(1.9, 0.32, 0.45), this.paintMat, 0, 0.44, -2.05);
    add(new THREE.BoxGeometry(1.96, 0.1, 0.35), this.darkMat, 0, 0.26, -2.12);

    // cabin / roof
    add(new THREE.BoxGeometry(1.56, 0.52, 1.85), this.paintMat, 0, 1.05, -0.05);
    add(new THREE.BoxGeometry(1.62, 0.14, 1.95), this.paintMat, 0, 1.32, -0.05);
    // kaca depan & samping
    add(new THREE.BoxGeometry(1.48, 0.42, 0.08), this.glassMat, 0, 1.04, -0.98, -0.52, 0, 0);
    add(new THREE.BoxGeometry(1.48, 0.38, 0.08), this.glassMat, 0, 1.05, 0.88, 0.45, 0, 0);
    add(new THREE.BoxGeometry(0.06, 0.36, 1.55), this.glassMat, -0.8, 1.04, -0.05);
    add(new THREE.BoxGeometry(0.06, 0.36, 1.55), this.glassMat, 0.8, 1.04, -0.05);

    // fender melebar
    for (const sx of [-1, 1]) {
      add(new THREE.BoxGeometry(0.28, 0.36, 1.25), this.paintMat, sx * 0.94, 0.56, -1.25);
      add(new THREE.BoxGeometry(0.28, 0.38, 1.35), this.paintMat, sx * 0.94, 0.58, 1.22);
      // side skirt
      add(new THREE.BoxGeometry(0.14, 0.18, 2.1), this.darkMat, sx * 0.95, 0.28, 0);
      // spion
      add(new THREE.BoxGeometry(0.22, 0.1, 0.14), this.paintMat, sx * 0.98, 1.02, -0.72);
    }

    // bagasi + spoiler
    add(new THREE.BoxGeometry(1.82, 0.28, 1.0), this.paintMat, 0, 0.78, 1.55);
    add(new THREE.BoxGeometry(1.86, 0.08, 0.32), this.darkMat, 0, 1.04, 2.02);
    add(new THREE.BoxGeometry(0.08, 0.24, 0.16), this.darkMat, -0.68, 0.92, 2.0);
    add(new THREE.BoxGeometry(0.08, 0.24, 0.16), this.darkMat, 0.68, 0.92, 2.0);
    // bumper belakang + diffuser
    add(new THREE.BoxGeometry(1.9, 0.32, 0.35), this.darkMat, 0, 0.42, 2.05);

    // knalpot ganda
    for (const sx of [-0.45, 0.45]) {
      const ex = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.3, 10), this.chromeMat);
      ex.rotation.x = Math.PI / 2;
      ex.position.set(sx, 0.36, 2.2);
      this.bodyGroup.add(ex);
    }

    // headlight LED
    this.headMat = new THREE.MeshStandardMaterial({
      color: 0xffffff, emissive: 0xfff2cc, emissiveIntensity: 2.2, roughness: 0.2
    });
    for (const sx of [-0.62, 0.62]) {
      add(new THREE.BoxGeometry(0.42, 0.14, 0.08), this.headMat, sx, 0.72, -2.18, 0, 0, sx * -0.08);
      // DRL
      add(new THREE.BoxGeometry(0.34, 0.05, 0.06), this.headMat, sx, 0.58, -2.17);
    }

    // taillight LED
    this.tailMat = new THREE.MeshStandardMaterial({
      color: 0xff1111, emissive: 0xff0000, emissiveIntensity: 1.4, roughness: 0.25
    });
    for (const sx of [-0.58, 0.58]) {
      add(new THREE.BoxGeometry(0.48, 0.12, 0.08), this.tailMat, sx, 0.78, 2.19);
    }

    // lampu rem tengah
    add(new THREE.BoxGeometry(0.55, 0.06, 0.06), this.tailMat, 0, 1.18, 0.96);

    // wheels
    this.wheels = [];
    this.frontWheels = [];
    const wheelPositions = [
      [-0.92, 0.42, -1.38, true], [0.92, 0.42, -1.38, true],
      [-0.94, 0.44, 1.38, false], [0.94, 0.44, 1.38, false]
    ];
    for (const [x, y, z, isFront] of wheelPositions) {
      const wheelGroup = new THREE.Group();
      const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.32, 22), this.rubberMat);
      tire.rotation.z = Math.PI / 2;
      tire.castShadow = true;
      wheelGroup.add(tire);

      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.34, 16), this.chromeMat);
      rim.rotation.z = Math.PI / 2;
      wheelGroup.add(rim);

      // 5 spokes
      for (let s = 0; s < 5; s++) {
        const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.06, 0.14), this.chromeMat);
        spoke.rotation.x = (s / 5) * Math.PI * 2;
        wheelGroup.add(spoke);
      }
      // brake disc
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.36, 12), this.darkMat);
      disc.rotation.z = Math.PI / 2;
      wheelGroup.add(disc);

      wheelGroup.position.set(x, y, z);
      this.mesh.add(wheelGroup);
      this.wheels.push(wheelGroup);
      if (isFront) this.frontWheels.push(wheelGroup);
    }

    // nitro flames
    this.flameMat = new THREE.MeshBasicMaterial({
      color: 0x33ccff, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending
    });
    this.flames = [];
    for (const sx of [-0.45, 0.45]) {
      const f = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.9, 8), this.flameMat);
      f.rotation.x = -Math.PI / 2;
      f.position.set(sx, 0.36, 2.62);
      f.visible = false;
      this.bodyGroup.add(f);
      this.flames.push(f);
    }

    // headlight spotlight (player only)
    if (this.isPlayer) {
      this.spot = new THREE.SpotLight(0xfff2dd, 2.8, 48, Math.PI / 5.5, 0.5, 1.4);
      this.spot.position.set(0, 0.8, -2.0);
      this.spot.target.position.set(0, 0.1, -14);
      this.mesh.add(this.spot);
      this.mesh.add(this.spot.target);

      // underglow nitro
      this.glowLight = new THREE.PointLight(0x00ccff, 0, 9);
      this.glowLight.position.set(0, 0.3, 0);
      this.mesh.add(this.glowLight);
    }
  }

  resetAt(point, tangent, lap = 1) {
    this.mesh.position.set(point.x, 0, point.z);
    this.mesh.rotation.set(0, Math.atan2(-tangent.x, -tangent.z), 0);
    this.bodyGroup.rotation.set(0, 0, 0);
    this.speed = 0;
    this.lap = lap;
    this.lapTime = 0;
    this.totalTime = 0;
    this.finished = false;
    this.nitroAvailable = 100;
    this.nitroActive = false;
    this._prevT = 0;
  }

  update(dt, input, effects, sampleInfo) {
    // FIX SETIR: kiri = +1 (putar Y positif = kiri di Three.js), kanan = -1
    const steer = (input.left ? 1 : 0) - (input.right ? 1 : 0);
    const throttle = (input.gas ? 1 : 0) - (input.brake ? 1 : 0);
    this.braking = input.brake;

    // nitro
    if (input.nitro && this.nitroAvailable > 0) {
      this.nitroActive = true;
      this.nitroAvailable = Math.max(0, this.nitroAvailable - 26 * dt);
    } else {
      this.nitroActive = false;
      this.nitroAvailable = Math.min(100, this.nitroAvailable + 4.5 * dt);
    }

    const maxSpeed = this.nitroActive ? this.maxSpeed * 1.42 : this.maxSpeed;
    if (throttle > 0) {
      const taper = 1 - Math.min(0.65, Math.abs(this.speed) / maxSpeed);
      this.speed += this.accel * throttle * taper * dt * (this.nitroActive ? 2.1 : 1);
    } else if (throttle < 0) {
      if (this.speed > 0) this.speed -= this.brakePower * dt;
      else this.speed += this.brakePower * 0.35 * throttle * dt;
    } else {
      this.speed *= (1 - 0.55 * dt);
    }

    // drag
    this.speed *= (1 - 0.22 * dt);
    this.speed = Math.max(-this.maxSpeed * 0.28, Math.min(maxSpeed, this.speed));

    // steering physics
    const absSpeed = Math.abs(this.speed);
    const speedFactor = Math.min(1, absSpeed / 12);
    const highSpeedSteerDamp = 1 - Math.min(0.35, absSpeed / this.maxSpeed * 0.35);
    const direction = this.speed >= 0 ? 1 : -1;

    // drift jika belok keras di kecepatan tinggi
    const drifting = Math.abs(steer) > 0.5 && absSpeed > 28 && (input.brake || Math.abs(steer) > 0.9);
    this.driftAmount += ((drifting ? 1 : 0) - this.driftAmount) * Math.min(1, dt * 6);

    const turnRate = this.turnSpeed * steer * speedFactor * highSpeedSteerDamp * direction * (1 + this.driftAmount * 0.28);
    this.mesh.rotation.y += turnRate * dt;

    // gerak maju
    this.forward.set(0, 0, -1).applyEuler(this.mesh.rotation);
    this.mesh.position.addScaledVector(this.forward, this.speed * dt);

    // visual body roll & pitch
    this.steerVisual += (steer - this.steerVisual) * Math.min(1, dt * 9);
    const targetRoll = -this.steerVisual * 0.065 * speedFactor;
    const targetPitch = (throttle < 0 ? 0.03 : (throttle > 0 ? -0.025 : 0));
    this.bodyGroup.rotation.z += (targetRoll - this.bodyGroup.rotation.z) * Math.min(1, dt * 8);
    this.bodyGroup.rotation.x += (targetPitch - this.bodyGroup.rotation.x) * Math.min(1, dt * 6);

    // wheel spin & front steer
    const wheelSpin = (this.speed * dt) / 0.42;
    for (const w of this.wheels) w.rotation.x += wheelSpin * (w.position.z < 0 ? 1 : 1);
    const frontAngle = steer * 0.42;
    for (const fw of this.frontWheels) {
      fw.rotation.y += (frontAngle - fw.rotation.y) * Math.min(1, dt * 12);
    }

    // brake light
    this.tailMat.emissiveIntensity = input.brake ? 3.6 : 1.4;

    // nitro flames & glow
    const active = this.nitroActive;
    this.flames.forEach((f, i) => {
      f.visible = active;
      if (active) f.scale.setScalar(0.8 + Math.random() * 0.5);
    });
    if (this.isPlayer && this.glowLight) {
      this.glowLight.intensity = active ? 3.2 : 0;
    }

    // smoke / drift effects
    if (effects) {
      this.smokeTimer -= dt;
      if ((this.driftAmount > 0.35 || (input.brake && absSpeed > 18)) && this.smokeTimer <= 0) {
        this.smokeTimer = 0.035;
        const back = new THREE.Vector3(0, 0, 1).applyEuler(this.mesh.rotation);
        for (const sx of [-0.9, 0.9]) {
          const p = this.mesh.position.clone()
            .addScaledVector(back, 1.4)
            .add(new THREE.Vector3(sx, 0.25, 0).applyEuler(this.mesh.rotation));
          const v = back.clone().multiplyScalar(1.2).add(new THREE.Vector3((Math.random() - 0.5) * 1.2, 0.8 + Math.random(), (Math.random() - 0.5) * 1.2));
          effects.spawnSmoke(p, v, 1.0 + Math.random() * 0.5, 0.85);
        }
      }
      if (active && Math.random() < 0.6) {
        const back = new THREE.Vector3(0, 0, 1).applyEuler(this.mesh.rotation);
        const p = this.mesh.position.clone().addScaledVector(back, 2.25).add(new THREE.Vector3(0, 0.38, 0));
        effects.spawnNitroBurst(p, this.forward);
      }
    }
  }

  getSpeedKmh() {
    return Math.abs(this.speed) * 3.6;
  }
}
