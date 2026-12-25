import * as THREE from 'three';

export class Track {
  constructor(scene) {
    this.scene = scene;
    this.width = 12;
    this.samples = 200;
    this.createTrack();
  }

  createTrack() {
    const points = [
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(100, 0, 0),
      new THREE.Vector3(180, 0, 40),
      new THREE.Vector3(220, 0, 120),
      new THREE.Vector3(200, 0, 200),
      new THREE.Vector3(120, 0, 220),
      new THREE.Vector3(40, 0, 200),
      new THREE.Vector3(-20, 0, 160),
      new THREE.Vector3(-40, 0, 80)
    ];
    this.curve = new THREE.CatmullRomCurve3(points, true, 'catmullrom', 0.5);

    const roadGeo = this.buildRoadGeometry();
    const roadMat = new THREE.MeshStandardMaterial({ color: 0x2a2a2a, roughness: 0.9 });
    const roadMesh = new THREE.Mesh(roadGeo, roadMat);
    this.scene.add(roadMesh);

    this.buildCenterLine();
    this.buildBarriers();
    this.buildStartLine();
  }

  buildRoadGeometry() {
    const segments = this.samples;
    const positions = [];
    const uvs = [];
    const indices = [];

    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      const point = this.curve.getPointAt(t);
      const tangent = this.curve.getTangentAt(t);
      const normal = new THREE.Vector3(-tangent.z, 0, tangent.x).normalize();

      const left = point.clone().addScaledVector(normal, this.width / 2);
      const right = point.clone().addScaledVector(normal, -this.width / 2);

      positions.push(left.x, left.y, left.z);
      positions.push(right.x, right.y, right.z);
      uvs.push(0, t * 10, 1, t * 10);

      if (i < segments) {
        const a = i * 2, b = i * 2 + 1, c = (i + 1) * 2, d = (i + 1) * 2 + 1;
        indices.push(a, c, b, b, c, d);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }

  buildCenterLine() {
    const points = [];
    for (let i = 0; i <= 200; i++) points.push(this.curve.getPointAt(i / 200));
    const geo = new THREE.BufferGeometry().setFromPoints(points);
    const mat = new THREE.LineDashedMaterial({ color: 0xffff00, dashSize: 2, gapSize: 3 });
    const line = new THREE.Line(geo, mat);
    line.computeLineDistances();
    line.position.y = 0.02;
    this.scene.add(line);
  }

  buildBarriers() {
    const wallMat = new THREE.MeshStandardMaterial({
      color: 0xffd700, roughness: 0.7, metalness: 0.3, side: THREE.DoubleSide
    });
    const wallHeight = 0.8;
    const wallThickness = 0.5;

    for (let side = -1; side <= 1; side += 2) {
      const positions = [];
      const indices = [];
      for (let i = 0; i <= this.samples; i++) {
        const t = i / this.samples;
        const point = this.curve.getPointAt(t);
        const tangent = this.curve.getTangentAt(t);
        const normal = new THREE.Vector3(-tangent.z, 0, tangent.x).normalize();
        const offset = normal.clone().multiplyScalar(side * (this.width / 2 + wallThickness / 2));
        const base = point.clone().add(offset);

        positions.push(base.x, 0, base.z, base.x, wallHeight, base.z);

        if (i < this.samples) {
          const a = i * 2, b = i * 2 + 1, c = (i + 1) * 2, d = (i + 1) * 2 + 1;
          indices.push(a, c, b, b, c, d);
        }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geo.setIndex(indices);
      geo.computeVertexNormals();
      this.scene.add(new THREE.Mesh(geo, wallMat));
    }
  }

  buildStartLine() {
    const point = this.curve.getPointAt(0);
    const tangent = this.curve.getTangentAt(0);
    const normal = new THREE.Vector3(-tangent.z, 0, tangent.x).normalize();

    const geo = new THREE.PlaneGeometry(this.width, 2);
    const mat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.5,
      side: THREE.DoubleSide
    });
    const line = new THREE.Mesh(geo, mat);
    line.position.copy(point);
    line.position.y = 0.05;
    line.rotation.x = -Math.PI / 2;
    const angle = Math.atan2(tangent.x, tangent.z);
    line.rotation.z = -angle;
    this.scene.add(line);
  }

  getNearestInfo(position) {
    let minDist = Infinity, bestT = 0;
    for (let i = 0; i <= 100; i++) {
      const t = i / 100;
      const p = this.curve.getPointAt(t);
      const d = p.distanceToSquared(position);
      if (d < minDist) { minDist = d; bestT = t; }
    }
    for (let i = -5; i <= 5; i++) {
      const t = Math.max(0, Math.min(1, bestT + i / 500));
      const p = this.curve.getPointAt(t);
      const d = p.distanceToSquared(position);
      if (d < minDist) { minDist = d; bestT = t; }
    }
    const point = this.curve.getPointAt(bestT);
    const tangent = this.curve.getTangentAt(bestT);
    const normal = new THREE.Vector3(-tangent.z, 0, tangent.x).normalize();
    const lateral = position.clone().sub(point).dot(normal);
    return { t: bestT, point, tangent, normal, lateral };
  }

  clampToTrack(car) {
    const info = this.getNearestInfo(car.mesh.position);
    const maxLateral = this.width / 2 - 1.2;
    if (Math.abs(info.lateral) > maxLateral) {
      const corrected = info.point.clone().addScaledVector(info.normal, Math.sign(info.lateral) * maxLateral);
      car.mesh.position.x = corrected.x;
      car.mesh.position.z = corrected.z;
      car.speed *= 0.85;
    }
    car.currentT = info.t;
  }
}
