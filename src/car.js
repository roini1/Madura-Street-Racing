import * as THREE from 'three';

export class Car {
  constructor(scene, color = 0xff2a2a, isPlayer = false) {
    this.isPlayer = isPlayer;
    this.speed = 0;
    this.maxSpeed = 55;
    this.accel = 20;
    this.brakePower = 40;
    this.turnSpeed = 2.0;
    this.nitroAvailable = 100;
    this.nitroActive = false;
    this.lap = 1;
    this.lapTime = 0;
    this.currentT = 0;
    this.raceProgress = 1;
    this.finished = false;

    this.mesh = this.createMesh(color);
    scene.add(this.mesh);

    this.forward = new THREE.Vector3(0, 0, -1);
    this._prevT = 0;
  }

  createMesh(color) {
    const group = new THREE.Group();

    const body = new THREE.Mesh(
      new THREE.BoxGeometry(1.8, 0.6, 4.0),
      new THREE.MeshStandardMaterial({ color, metalness: 0.6, roughness: 0.3 })
    );
    body.position.y = 0.5;
    group.add(body);

    const cabin = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 0.55, 1.8),
      new THREE.MeshStandardMaterial({ color: 0x111111, metalness: 0.8, roughness: 0.2 })
    );
    cabin.position.set(0, 1.0, -0.1);
    group.add(cabin);

    const wheelGeo = new THREE.CylinderGeometry(0.4, 0.4, 0.3, 12);
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.9 });
    const positions = [
      [-0.95, 0.4, 1.3], [0.95, 0.4, 1.3],
      [-0.95, 0.4, -1.3], [0.95, 0.4, -1.3]
    ];
    this.wheels = [];
    positions.forEach(pos => {
      const w = new THREE.Mesh(wheelGeo, wheelMat);
      w.rotation.z = Math.PI / 2;
      w.position.set(...pos);
      group.add(w);
      this.wheels.push(w);
    });

    const lightGeo = new THREE.BoxGeometry(0.3, 0.15, 0.05);
    const lightMat = new THREE.MeshStandardMaterial({ color: 0xffffaa, emissive: 0xffffaa, emissiveIntensity: 2 });
    const hl1 = new THREE.Mesh(lightGeo, lightMat);
    hl1.position.set(-0.6, 0.6, -2.01);
    const hl2 = new THREE.Mesh(lightGeo, lightMat);
    hl2.position.set(0.6, 0.6, -2.01);
    group.add(hl1, hl2);

    const tailMat = new THREE.MeshStandardMaterial({ color: 0xff0000, emissive: 0xff0000, emissiveIntensity: 2 });
    const tl1 = new THREE.Mesh(lightGeo, tailMat);
    tl1.position.set(-0.6, 0.6, 2.01);
    const tl2 = new THREE.Mesh(lightGeo, tailMat);
    tl2.position.set(0.6, 0.6, 2.01);
    group.add(tl1, tl2);

    return group;
  }

  update(dt, input) {
    const throttle = input.throttle;
    const steer = input.steer;

    if (input.nitro && this.nitroAvailable > 0) {
      this.nitroActive = true;
      this.nitroAvailable = Math.max(0, this.nitroAvailable - 30 * dt);
    } else {
      this.nitroActive = false;
      this.nitroAvailable = Math.min(100, this.nitroAvailable + 5 * dt);
    }

    const maxSpeed = this.nitroActive ? this.maxSpeed * 1.4 : this.maxSpeed;
    if (throttle > 0) {
      this.speed += this.accel * throttle * dt * (this.nitroActive ? 2 : 1);
    } else if (throttle < 0) {
      this.speed += this.brakePower * throttle * dt;
    }

    this.speed *= (1 - 0.4 * dt);
    this.speed = Math.max(-this.maxSpeed * 0.3, Math.min(maxSpeed, this.speed));

    const speedFactor = Math.min(1, Math.abs(this.speed) / 10);
    const direction = this.speed >= 0 ? 1 : -1;
    const turnRate = this.turnSpeed * steer * speedFactor * direction;
    this.mesh.rotation.y += turnRate * dt;

    this.forward.set(0, 0, -1).applyEuler(this.mesh.rotation);
    this.mesh.position.addScaledVector(this.forward, this.speed * dt);

    const wheelSpin = this.speed * dt * 2;
    this.wheels.forEach(w => { w.rotation.x += wheelSpin; });

    const steerAngle = steer * 0.4;
    this.wheels[0].rotation.y = steerAngle;
    this.wheels[1].rotation.y = steerAngle;

    this.mesh.rotation.z = -steer * 0.05 * speedFactor;
  }

  getSpeedKmh() {
    return Math.abs(this.speed) * 3.6;
  }
}
