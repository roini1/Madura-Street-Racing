import * as THREE from 'three';
import {
  createSandPBR, createGrassPBR, createWaterNormalTexture,
  createEnvMapCanvas, createLightShaftTexture
} from './textures.js';

export class World {
  constructor(scene, renderer) {
    this.scene = scene;
    this.renderer = renderer;
    this.waterNormal = createWaterNormalTexture();

    // Inisialisasi array DULU sebelum setup dipanggil
    this.clouds = [];
    this.shafts = [];

    this.setupEnvironmentMap();
    this.setupSkyAndFog();
    this.setupOcean();
    this.setupIsland();
    this.setupSuramaduBridge();
    this.setupMaduraLandmarks();
    this.setupVegetation();
    this.setupLights();
    this.setupVolumetricSun();
    this.setupClouds();
  }

  setupEnvironmentMap() {
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const envCanvas = createEnvMapCanvas();
    const envTex = new THREE.CanvasTexture(envCanvas);
    envTex.mapping = THREE.EquirectangularReflectionMapping;
    envTex.colorSpace = THREE.SRGBColorSpace;

    const tempScene = new THREE.Scene();
    tempScene.background = envTex;
    const rt = pmrem.fromScene(tempScene, 0.04);
    this.scene.environment = rt.texture;
    pmrem.dispose();
  }

  setupSkyAndFog() {
    const skyGeo = new THREE.SphereGeometry(1200, 32, 20);
    const skyMat = new THREE.ShaderMaterial({
      uniforms: {
        topColor: { value: new THREE.Color(0x173b72) },
        midColor: { value: new THREE.Color(0x6a7fae) },
        horizonColor: { value: new THREE.Color(0xffa45b) },
        sunDir: { value: new THREE.Vector3(0.45, 0.18, -0.87).normalize() }
      },
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 topColor;
        uniform vec3 midColor;
        uniform vec3 horizonColor;
        uniform vec3 sunDir;
        varying vec3 vWorldPos;
        void main() {
          vec3 dir = normalize(vWorldPos);
          float h = clamp(dir.y, 0.0, 1.0);
          vec3 col = mix(horizonColor, midColor, smoothstep(0.0, 0.22, h));
          col = mix(col, topColor, smoothstep(0.2, 0.75, h));
          float sun = max(dot(dir, normalize(sunDir)), 0.0);
          col += vec3(1.0, 0.82, 0.55) * pow(sun, 180.0) * 3.0;
          col += vec3(1.0, 0.55, 0.25) * pow(sun, 12.0) * 0.45;
          gl_FragColor = vec4(col, 1.0);
        }
      `,
      side: THREE.BackSide,
      depthWrite: false
    });
    this.scene.add(new THREE.Mesh(skyGeo, skyMat));
    this.scene.fog = new THREE.FogExp2(0xd9905c, 0.00125);
  }

  setupOcean() {
    const waterGeo = new THREE.PlaneGeometry(2600, 2600, 48, 48);
    const waterMat = new THREE.MeshStandardMaterial({
      color: 0x0d5b7a,
      roughness: 0.12,
      metalness: 0.6,
      normalMap: this.waterNormal,
      normalScale: new THREE.Vector2(1.2, 1.2),
      envMapIntensity: 1.5
    });
    this.water = new THREE.Mesh(waterGeo, waterMat);
    this.water.rotation.x = -Math.PI / 2;
    this.water.position.y = -0.65;
    this.scene.add(this.water);
  }

  setupIsland() {
    const grass = createGrassPBR(55);
    const landGeo = new THREE.CircleGeometry(520, 64);
    const landMat = new THREE.MeshStandardMaterial({
      map: grass.map,
      normalMap: grass.normalMap,
      normalScale: new THREE.Vector2(0.6, 0.6),
      roughness: 0.95,
      metalness: 0.0
    });
    const land = new THREE.Mesh(landGeo, landMat);
    land.rotation.x = -Math.PI / 2;
    land.position.set(95, -0.12, 130);
    land.receiveShadow = true;
    this.scene.add(land);

    const sand = createSandPBR(60);
    const sandMat = new THREE.MeshStandardMaterial({
      map: sand.map,
      normalMap: sand.normalMap,
      normalScale: new THREE.Vector2(0.5, 0.5),
      roughness: 0.9
    });
    const beach = new THREE.Mesh(new THREE.RingGeometry(490, 560, 64), sandMat);
    beach.rotation.x = -Math.PI / 2;
    beach.position.set(95, -0.28, 130);
    this.scene.add(beach);
  }

  setupVolumetricSun() {
    const shaftTex = createLightShaftTexture();
    const mat = new THREE.MeshBasicMaterial({
      map: shaftTex,
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    for (let i = 0; i < 8; i++) {
      const geo = new THREE.PlaneGeometry(28, 180);
      const shaft = new THREE.Mesh(geo, mat.clone());
      shaft.position.set(
        -120 + i * 55,
        110,
        -320 + Math.sin(i * 1.7) * 60
      );
      shaft.rotation.z = -0.55;
      shaft.rotation.y = 0.3;
      this.scene.add(shaft);
      this.shafts.push(shaft);
    }
  }

  setupSuramaduBridge() {
    const g = new THREE.Group();
    const concrete = new THREE.MeshStandardMaterial({ color: 0xc9ced4, roughness: 0.62, metalness: 0.25 });
    const towerMat = new THREE.MeshStandardMaterial({ color: 0xd7dce2, roughness: 0.5, metalness: 0.4 });
    const cableMat = new THREE.MeshStandardMaterial({ color: 0xe8ecf0, metalness: 0.85, roughness: 0.22 });
    const redLight = new THREE.MeshStandardMaterial({ color: 0xff1111, emissive: 0xff0000, emissiveIntensity: 6 });

    const deck = new THREE.Mesh(new THREE.BoxGeometry(110, 1.6, 12), concrete);
    deck.position.y = 42;
    deck.castShadow = true;
    g.add(deck);

    for (const tx of [-32, 32]) {
      for (const tz of [-5.5, 5.5]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(3.2, 88, 3.2), towerMat);
        leg.position.set(tx, 40, tz);
        leg.castShadow = true;
        g.add(leg);
      }
      for (const cy of [32, 62, 82]) {
        const beam = new THREE.Mesh(new THREE.BoxGeometry(3.0, 2.4, 14), towerMat);
        beam.position.set(tx, cy, 0);
        g.add(beam);
      }
      const topLight = new THREE.Mesh(new THREE.SphereGeometry(0.6, 8, 8), redLight);
      topLight.position.set(tx, 85.5, 0);
      g.add(topLight);
    }

    for (const tx of [-32, 32]) {
      for (const sideZ of [-5.2, 5.2]) {
        for (let k = 1; k <= 9; k++) {
          const dir = tx < 0 ? -1 : 1;
          const reach = k * 4.6;
          const startX = tx + dir * 1.5;
          const endX = tx - dir * reach;
          const start = new THREE.Vector3(startX, 78 - k * 1.8, sideZ);
          const end = new THREE.Vector3(endX, 42.9, sideZ);
          const len = start.distanceTo(end);
          const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, len, 5), cableMat);
          cable.position.copy(start).add(end).multiplyScalar(0.5);
          cable.lookAt(end);
          cable.rotateX(Math.PI / 2);
          g.add(cable);
        }
      }
    }

    const lampMat = new THREE.MeshStandardMaterial({
      color: 0xfff0aa, emissive: 0xffdd77, emissiveIntensity: 5
    });
    for (let x = -50; x <= 50; x += 10) {
      for (const z of [-5, 5]) {
        const l = new THREE.Mesh(new THREE.SphereGeometry(0.32, 6, 6), lampMat);
        l.position.set(x, 45, z);
        g.add(l);
      }
    }

    g.position.set(170, -2, -190);
    g.rotation.y = -0.42;
    g.scale.setScalar(1.15);
    this.scene.add(g);
  }

  setupMaduraLandmarks() {
    const buildRumahAdat = (x, z, ry = 0) => {
      const g = new THREE.Group();
      const wallMat = new THREE.MeshStandardMaterial({ color: 0xf2ead8, roughness: 0.85 });
      const woodMat = new THREE.MeshStandardMaterial({ color: 0x6b4428, roughness: 0.8 });
      const roofMat = new THREE.MeshStandardMaterial({ color: 0xb53a22, roughness: 0.7 });

      const body = new THREE.Mesh(new THREE.BoxGeometry(9, 3.6, 6), wallMat);
      body.position.y = 1.8; body.castShadow = true; body.receiveShadow = true;
      g.add(body);

      for (const sx of [-4.2, 0, 4.2]) {
        for (const sz of [-3.2, 3.2]) {
          const col = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.25, 4.0, 8), woodMat);
          col.position.set(sx, 2.0, sz);
          g.add(col);
        }
      }
      const roof1 = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.7, 7.4), roofMat);
      roof1.position.y = 4.0; g.add(roof1);
      const roof2 = new THREE.Mesh(new THREE.BoxGeometry(8.2, 1.2, 5.4), roofMat);
      roof2.position.y = 4.9; roof2.scale.x = 0.92; g.add(roof2);
      const roofTop = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.5, 3.4), roofMat);
      roofTop.position.y = 6.1; g.add(roofTop);
      for (const sx of [-1, 1]) {
        const horn = new THREE.Mesh(new THREE.ConeGeometry(0.5, 2.4, 5), roofMat);
        horn.position.set(sx * 2.8, 7.4, 0);
        horn.rotation.z = sx * -0.35;
        g.add(horn);
      }
      g.position.set(x, 0, z);
      g.rotation.y = ry;
      this.scene.add(g);
    };

    buildRumahAdat(-10, 260, 0.4);
    buildRumahAdat(45, 315, 0.1);
    buildRumahAdat(250, 320, -0.5);
    buildRumahAdat(330, 40, -1.2);

    const buildMasjid = (x, z, ry = 0) => {
      const g = new THREE.Group();
      const wallMat = new THREE.MeshStandardMaterial({ color: 0xf5f3ea, roughness: 0.75 });
      const domeMat = new THREE.MeshStandardMaterial({ color: 0x1f8a70, metalness: 0.55, roughness: 0.22 });
      const goldMat = new THREE.MeshStandardMaterial({ color: 0xffd700, metalness: 0.9, roughness: 0.2 });

      const base = new THREE.Mesh(new THREE.BoxGeometry(12, 6, 12), wallMat);
      base.position.y = 3; base.castShadow = true; base.receiveShadow = true;
      g.add(base);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(4.2, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2), domeMat);
      dome.position.y = 6.1; dome.castShadow = true; g.add(dome);
      const finial = new THREE.Mesh(new THREE.ConeGeometry(0.3, 1.8, 8), goldMat);
      finial.position.y = 10.8; g.add(finial);

      const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.1, 16, 12), wallMat);
      tower.position.set(8, 8, 0); tower.castShadow = true; g.add(tower);
      const towerDome = new THREE.Mesh(new THREE.ConeGeometry(1.3, 3.2, 12), domeMat);
      towerDome.position.set(8, 17.5, 0); g.add(towerDome);

      g.position.set(x, 0, z);
      g.rotation.y = ry;
      this.scene.add(g);
    };
    buildMasjid(140, 350, 0.2);
  }

  setupVegetation() {
    const trunkGeo = new THREE.CylinderGeometry(0.16, 0.28, 6.5, 7);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6a4a2a, roughness: 0.92 });
    const leafGeo = new THREE.ConeGeometry(0.9, 3.2, 5);
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x1e6b28, roughness: 0.85 });

    const palmPositions = [];
    for (let i = 0; i < 70; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 80 + Math.random() * 330;
      const x = 95 + Math.cos(a) * r;
      const z = 130 + Math.sin(a) * r;
      if (x > -60 && x < 310 && z > -40 && z < 320 && Math.random() < 0.55) continue;
      palmPositions.push([x, z, 0.75 + Math.random() * 0.55]);
    }

    const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, palmPositions.length);
    const leafInst = new THREE.InstancedMesh(leafGeo, leafMat, palmPositions.length * 6);
    const dummy = new THREE.Object3D();
    let leafCount = 0;

    palmPositions.forEach(([x, z, sc], idx) => {
      const lean = (Math.random() - 0.5) * 0.25;
      dummy.position.set(x, 3.25 * sc, z);
      dummy.rotation.set(lean, Math.random() * Math.PI * 2, lean * 0.7);
      dummy.scale.setScalar(sc);
      dummy.updateMatrix();
      trunkInst.setMatrixAt(idx, dummy.matrix);

      const topY = 6.4 * sc;
      for (let k = 0; k < 6; k++) {
        const ang = (k / 6) * Math.PI * 2;
        const lx = x + Math.cos(ang) * 1.35 * sc;
        const lz = z + Math.sin(ang) * 1.35 * sc;
        dummy.position.set(lx, topY + (k % 2 ? 0.1 : -0.15), lz);
        dummy.rotation.set(Math.cos(ang) * 1.15, ang, -Math.sin(ang) * 1.15);
        dummy.scale.set(sc * 0.65, sc * 0.85, sc * 0.65);
        dummy.updateMatrix();
        leafInst.setMatrixAt(leafCount++, dummy.matrix);
      }
    });
    leafInst.count = leafCount;
    trunkInst.castShadow = true;
    leafInst.castShadow = true;
    this.scene.add(trunkInst, leafInst);

    const rockMat = new THREE.MeshStandardMaterial({ color: 0x6f6c66, roughness: 0.95 });
    const rockGeo = new THREE.DodecahedronGeometry(1.6, 0);
    for (let i = 0; i < 24; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 440 + Math.random() * 85;
      const rock = new THREE.Mesh(rockGeo, rockMat);
      rock.position.set(95 + Math.cos(a) * r, 0.2, 130 + Math.sin(a) * r);
      rock.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
      const s = 0.6 + Math.random() * 1.6;
      rock.scale.set(s, s * 0.65, s);
      rock.castShadow = true;
      this.scene.add(rock);
    }
  }

  setupClouds() {
    const cloudMat = new THREE.MeshBasicMaterial({
      color: 0xfff3e0, transparent: true, opacity: 0.55, depthWrite: false, fog: false
    });
    for (let i = 0; i < 14; i++) {
      const g = new THREE.Group();
      for (let j = 0; j < 4; j++) {
        const puff = new THREE.Mesh(new THREE.SphereGeometry(12 + Math.random() * 10, 8, 6), cloudMat);
        puff.position.set((j - 1.5) * 14, Math.random() * 4, Math.random() * 8);
        puff.scale.y = 0.45;
        g.add(puff);
      }
      const ang = Math.random() * Math.PI * 2;
      const r = 320 + Math.random() * 420;
      g.position.set(95 + Math.cos(ang) * r, 130 + Math.random() * 70, 130 + Math.sin(ang) * r);
      this.scene.add(g);
      this.clouds.push(g);
    }
  }

  setupLights() {
    this.hemi = new THREE.HemisphereLight(0xbfd8ff, 0x4a3a28, 0.85);
    this.scene.add(this.hemi);

    this.sun = new THREE.DirectionalLight(0xffd7a8, 2.9);
    this.sun.position.set(140, 180, -120);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(1024, 1024);
    this.sun.shadow.camera.near = 10;
    this.sun.shadow.camera.far = 420;
    this.sun.shadow.camera.left = -70;
    this.sun.shadow.camera.right = 70;
    this.sun.shadow.camera.top = 70;
    this.sun.shadow.camera.bottom = -70;
    this.sun.shadow.bias = -0.0005;
    this.scene.add(this.sun);
    this.scene.add(this.sun.target);

    const fill = new THREE.DirectionalLight(0x4d79ff, 0.45);
    fill.position.set(-100, 60, 140);
    this.scene.add(fill);
  }

  update(dt, focusPos) {
    if (this.waterNormal) {
      this.waterNormal.offset.x += dt * 0.018;
      this.waterNormal.offset.y += dt * 0.012;
    }
    for (const c of this.clouds) c.position.x += dt * 1.8;
    if (focusPos && this.sun) {
      this.sun.position.set(focusPos.x + 140, 180, focusPos.z - 120);
      this.sun.target.position.set(focusPos.x, 0, focusPos.z);
      this.sun.target.updateMatrixWorld();
    }
  }
}
