import * as THREE from 'three';
import { createAsphaltPBR, createCurbPBR, createBannerTexture } from './textures.js';

export class Track {
  constructor(scene) {
    this.scene = scene;
    this.width = 14;
    this.segments = 320;
    this.samples = 320;

    const pts = [
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(120, 0, 0),
      new THREE.Vector3(220, 0, 35),
      new THREE.Vector3(280, 0, 115),
      new THREE.Vector3(270, 0, 210),
      new THREE.Vector3(190, 0, 275),
      new THREE.Vector3(90, 0, 270),
      new THREE.Vector3(10, 0, 210),
      new THREE.Vector3(-65, 0, 140),
      new THREE.Vector3(-80, 0, 55)
    ];
    this.curve = new THREE.CatmullRomCurve3(pts, true, 'catmullrom', 0.45);

    this.precomputeSamples();
    this.buildRoad();
    this.buildCurbs();
    this.buildBarriers();
    this.buildStartGantry();
    this.buildStreetLamps();
  }

  precomputeSamples() {
    this.samplePoints = [];
    this.sampleTangents = [];
    this.sampleNormals = [];
    for (let i = 0; i <= this.samples; i++) {
      const t = (i % this.samples) / this.samples;
      const p = this.curve.getPointAt(t);
      const tan = this.curve.getTangentAt(t).normalize();
      const nor = new THREE.Vector3(-tan.z, 0, tan.x).normalize();
      this.samplePoints.push(p);
      this.sampleTangents.push(tan);
      this.sampleNormals.push(nor);
    }
  }

  buildRoad() {
    const positions = [];
    const uvs = [];
    const indices = [];
    const segs = this.segments;

    for (let i = 0; i <= segs; i++) {
      const idx = i % this.samples;
      const p = this.samplePoints[idx];
      const n = this.sampleNormals[idx];
      const left = p.clone().addScaledVector(n, this.width / 2);
      const right = p.clone().addScaledVector(n, -this.width / 2);
      positions.push(left.x, 0.02, left.z, right.x, 0.02, right.z);
      const v = (i / segs) * 90;
      uvs.push(0, v, 1, v);
      if (i < segs) {
        const a = i * 2, b = i * 2 + 1, c = (i + 1) * 2, d = (i + 1) * 2 + 1;
        indices.push(a, c, b, b, c, d);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    geo.computeTangents();

    const pbr = createAsphaltPBR();
    pbr.map.repeat.set(1, 1);
    pbr.roughnessMap.repeat.set(1, 1);
    pbr.normalMap.repeat.set(1, 1);

    const mat = new THREE.MeshStandardMaterial({
      map: pbr.map,
      roughnessMap: pbr.roughnessMap,
      normalMap: pbr.normalMap,
      normalScale: new THREE.Vector2(0.6, 0.6),
      roughness: 0.85,
      metalness: pbr.metalness,
      envMapIntensity: 0.7
    });

    const mesh = new THREE.Mesh(geo, mat);
    mesh.receiveShadow = true;
    this.scene.add(mesh);

    const linePts = [];
    for (let i = 0; i <= segs; i += 2) {
      const idx = i % this.samples;
      const p = this.samplePoints[idx];
      linePts.push(p.clone().setY(0.045));
    }
    const lineGeo = new THREE.BufferGeometry().setFromPoints(linePts);
    const lineMat = new THREE.LineDashedMaterial({ color: 0xf5d000, dashSize: 3.5, gapSize: 4.5 });
    const centerLine = new THREE.Line(lineGeo, lineMat);
    centerLine.computeLineDistances();
    this.scene.add(centerLine);
  }

  buildCurbs() {
    const pbr = createCurbPBR();
    const mat = new THREE.MeshStandardMaterial({
      map: pbr.map,
      roughnessMap: pbr.roughnessMap,
      roughness: 0.65,
      metalness: 0.1
    });
    const curbWidth = 0.85;
    const segs = this.segments;

    for (const side of [-1, 1]) {
      const positions = [], uvs = [], indices = [];
      for (let i = 0; i <= segs; i++) {
        const idx = i % this.samples;
        const p = this.samplePoints[idx];
        const n = this.sampleNormals[idx];
        const inner = p.clone().addScaledVector(n, side * (this.width / 2));
        const outer = p.clone().addScaledVector(n, side * (this.width / 2 + curbWidth));
        positions.push(inner.x, 0.07, inner.z, outer.x, 0.07, outer.z);
        const v = (i / segs) * 160;
        uvs.push(0, v, 1, v);
        if (i < segs) {
          const a = i * 2, b = i * 2 + 1, c = (i + 1) * 2, d = (i + 1) * 2 + 1;
          indices.push(a, c, b, b, c, d);
        }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      geo.setIndex(indices);
      geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, mat);
      m.receiveShadow = true;
      this.scene.add(m);
    }
  }

  buildBarriers() {
    const wallMat = new THREE.MeshStandardMaterial({
      color: 0xd8dde2,
      roughness: 0.35,
      metalness: 0.75,
      envMapIntensity: 1.0,
      side: THREE.DoubleSide
    });
    const postMat = new THREE.MeshStandardMaterial({ color: 0x3a3d44, metalness: 0.7, roughness: 0.4 });
    const height = 0.85;
    const segs = this.segments;

    for (const side of [-1, 1]) {
      const positions = [], indices = [];
      for (let i = 0; i <= segs; i++) {
        const idx = i % this.samples;
        const p = this.samplePoints[idx];
        const n = this.sampleNormals[idx];
        const base = p.clone().addScaledVector(n, side * (this.width / 2 + 1.15));
        positions.push(base.x, 0.05, base.z, base.x, height, base.z);
        if (i < segs) {
          const a = i * 2, b = i * 2 + 1, c = (i + 1) * 2, d = (i + 1) * 2 + 1;
          indices.push(a, c, b, b, c, d);
        }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geo.setIndex(indices);
      geo.computeVertexNormals();
      const wall = new THREE.Mesh(geo, wallMat);
      wall.castShadow = true;
      wall.receiveShadow = true;
      this.scene.add(wall);
    }

    const postGeo = new THREE.BoxGeometry(0.18, 1.0, 0.18);
    const maxPosts = Math.floor(this.samples / 10) * 2 + 2;
    const inst = new THREE.InstancedMesh(postGeo, postMat, maxPosts);
    const dummy = new THREE.Object3D();
    let count = 0;
    for (let i = 0; i < this.samples; i += 10) {
      const p = this.samplePoints[i];
      const n = this.sampleNormals[i];
      for (const side of [-1, 1]) {
        const pos = p.clone().addScaledVector(n, side * (this.width / 2 + 1.15));
        dummy.position.set(pos.x, 0.5, pos.z);
        dummy.updateMatrix();
        inst.setMatrixAt(count++, dummy.matrix);
      }
    }
    inst.count = count;
    inst.castShadow = true;
    this.scene.add(inst);
  }

  buildStartGantry() {
    const p = this.samplePoints[0];
    const tan = this.sampleTangents[0];
    const angle = Math.atan2(-tan.x, -tan.z);

    const g = new THREE.Group();
    const pillarMat = new THREE.MeshStandardMaterial({ color: 0x20242c, metalness: 0.7, roughness: 0.35 });
    for (const side of [-1, 1]) {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.55, 6.5, 0.55), pillarMat);
      pillar.position.set(side * (this.width / 2 + 0.6), 3.25, 0);
      pillar.castShadow = true;
      g.add(pillar);
    }
    const bannerTex = createBannerTexture();
    const bannerMat = new THREE.MeshStandardMaterial({
      map: bannerTex,
      emissiveMap: bannerTex,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 1.4, // trigger bloom
      roughness: 0.4
    });
    const banner = new THREE.Mesh(new THREE.BoxGeometry(this.width + 2.0, 2.1, 0.25), bannerMat);
    banner.position.y = 6.2;
    banner.castShadow = true;
    g.add(banner);

    const stripeMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 });
    for (let i = -3; i <= 3; i++) {
      for (let j = 0; j < 2; j++) {
        if ((i + j) % 2 === 0) {
          const sq = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.04, 0.9), stripeMat);
          sq.position.set(i * 0.95, 0.05, 0.1 + j * 0.95);
          g.add(sq);
        }
      }
    }

    g.position.copy(p);
    g.rotation.y = angle;
    this.scene.add(g);
  }

  buildStreetLamps() {
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x30343c, metalness: 0.75, roughness: 0.35 });
    const bulbMat = new THREE.MeshStandardMaterial({
      color: 0xfff0aa,
      emissive: new THREE.Color(0xffdd88),
      emissiveIntensity: 4.5
    });

    for (let i = 12; i < this.samples; i += 22) {
      const p = this.samplePoints[i];
      const n = this.sampleNormals[i];
      const side = (Math.floor(i / 22) % 2 === 0) ? 1 : -1;
      const base = p.clone().addScaledVector(n, side * (this.width / 2 + 1.8));

      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 6.2, 8), poleMat);
      pole.position.set(base.x, 3.1, base.z);
      pole.castShadow = true;
      this.scene.add(pole);

      const arm = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.1, 0.1), poleMat);
      arm.position.set(base.x - n.x * side * 0.8, 6.1, base.z - n.z * side * 0.8);
      arm.rotation.y = Math.atan2(-n.z, n.x);
      this.scene.add(arm);

      const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.14, 0.3), bulbMat);
      bulb.position.set(base.x - n.x * side * 1.5, 6.0, base.z - n.z * side * 1.5);
      this.scene.add(bulb);

      // volumetric glow sprite kecil
      const glowMat = new THREE.SpriteMaterial({
        map: createGlowSprite(),
        color: 0xffdd88,
        transparent: true,
        opacity: 0.35,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      const glow = new THREE.Sprite(glowMat);
      glow.position.copy(bulb.position);
      glow.scale.setScalar(2.6);
      this.scene.add(glow);
    }
  }

  getNearestInfo(position, hintIndex = 0) {
    let bestIdx = hintIndex;
    let minDist = Infinity;
    const range = 26;
    for (let off = -range; off <= range; off++) {
      const idx = (hintIndex + off + this.samples) % this.samples;
      const p = this.samplePoints[idx];
      const dx = p.x - position.x;
      const dz = p.z - position.z;
      const d = dx * dx + dz * dz;
      if (d < minDist) {
        minDist = d;
        bestIdx = idx;
      }
    }
    const point = this.samplePoints[bestIdx];
    const tangent = this.sampleTangents[bestIdx];
    const normal = this.sampleNormals[bestIdx];
    const lateral = (position.x - point.x) * normal.x + (position.z - point.z) * normal.z;
    const t = bestIdx / this.samples;
    return { index: bestIdx, t, point, tangent, normal, lateral };
  }

  clampToTrack(car) {
    const info = this.getNearestInfo(car.mesh.position, car.sampleIndex);
    car.sampleIndex = info.index;
    car.currentT = info.t;
    const maxLateral = this.width / 2 - 1.05;
    if (Math.abs(info.lateral) > maxLateral) {
      const sign = Math.sign(info.lateral);
      const corrected = info.point.clone().addScaledVector(info.normal, sign * maxLateral);
      car.mesh.position.x = corrected.x;
      car.mesh.position.z = corrected.z;
      car.speed *= 0.82;
    }
  }
}

// helper sprite glow
let _glowTexCache = null;
function createGlowSprite() {
  if (_glowTexCache) return _glowTexCache;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.4, 'rgba(255,220,150,0.6)');
  g.addColorStop(1, 'rgba(255,180,80,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  _glowTexCache = new THREE.CanvasTexture(c);
  return _glowTexCache;
}
