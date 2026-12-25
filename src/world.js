import * as THREE from 'three';

export class World {
  constructor(scene) {
    this.scene = scene;
    this.setupSky();
    this.setupGround();
    this.setupLandmarks();
    this.setupLights();
  }

  setupSky() {
    const skyGeo = new THREE.SphereGeometry(1000, 32, 15);
    const skyMat = new THREE.ShaderMaterial({
      uniforms: {
        topColor: { value: new THREE.Color(0x0077cc) },
        bottomColor: { value: new THREE.Color(0xffcc88) },
        offset: { value: 33 },
        exponent: { value: 0.6 }
      },
      vertexShader: `
        varying vec3 vWorldPosition;
        void main() {
          vec4 worldPosition = modelMatrix * vec4(position, 1.0);
          vWorldPosition = worldPosition.xyz;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 topColor;
        uniform vec3 bottomColor;
        uniform float offset;
        uniform float exponent;
        varying vec3 vWorldPosition;
        void main() {
          float h = normalize(vWorldPosition + offset).y;
          gl_FragColor = vec4(mix(bottomColor, topColor, max(pow(max(h, 0.0), exponent), 0.0)), 1.0);
        }
      `,
      side: THREE.BackSide
    });
    this.scene.add(new THREE.Mesh(skyGeo, skyMat));
    this.scene.fog = new THREE.Fog(0x88aadd, 100, 600);
  }

  setupGround() {
    const ocean = new THREE.Mesh(
      new THREE.PlaneGeometry(2000, 2000),
      new THREE.MeshStandardMaterial({ color: 0x1a5a8a, roughness: 0.3, metalness: 0.5 })
    );
    ocean.rotation.x = -Math.PI / 2;
    ocean.position.y = -0.5;
    this.scene.add(ocean);

    const land = new THREE.Mesh(
      new THREE.PlaneGeometry(800, 800),
      new THREE.MeshStandardMaterial({ color: 0x4a7a3a, roughness: 0.9 })
    );
    land.rotation.x = -Math.PI / 2;
    land.position.set(90, -0.1, 110);
    this.scene.add(land);

    const beach = new THREE.Mesh(
      new THREE.PlaneGeometry(600, 100),
      new THREE.MeshStandardMaterial({ color: 0xd4c88a, roughness: 1 })
    );
    beach.rotation.x = -Math.PI / 2;
    beach.position.set(90, -0.2, -30);
    this.scene.add(beach);
  }

  setupLandmarks() {
    this.buildSuramaduBridge();
    for (let i = 0; i < 25; i++) {
      this.buildPalmTree(Math.random() * 400 - 100, Math.random() * 400 - 100);
    }
    for (let i = 0; i < 15; i++) {
      this.buildBuilding(
        Math.random() * 400 - 50,
        Math.random() * 400 - 50,
        [0xddccaa, 0xeeaa88, 0xaaaaaa][Math.floor(Math.random() * 3)]
      );
    }
  }

  buildSuramaduBridge() {
    const bridgeMat = new THREE.MeshStandardMaterial({ color: 0xdddddd, metalness: 0.4, roughness: 0.6 });
    const towerMat = new THREE.MeshStandardMaterial({ color: 0xcccccc, metalness: 0.5, roughness: 0.4 });
    const g = new THREE.Group();

    for (let side = -1; side <= 1; side += 2) {
      const tower = new THREE.Mesh(new THREE.BoxGeometry(4, 60, 4), towerMat);
      tower.position.set(side * 20, 30, 0);
      g.add(tower);
    }
    const deck = new THREE.Mesh(new THREE.BoxGeometry(50, 1, 8), bridgeMat);
    deck.position.y = 50;
    g.add(deck);

    for (let i = 0; i < 6; i++) {
      const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 30, 4), bridgeMat);
      cable.position.set(-20 + i * 8, 35, 4);
      cable.rotation.z = Math.PI / 3;
      g.add(cable);
    }

    g.position.set(50, 0, -80);
    g.scale.set(0.5, 0.5, 0.5);
    this.scene.add(g);
  }

  buildPalmTree(x, z) {
    const g = new THREE.Group();
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.2, 0.3, 5, 8),
      new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 1 })
    );
    trunk.position.y = 2.5;
    g.add(trunk);

    for (let i = 0; i < 6; i++) {
      const leaf = new THREE.Mesh(
        new THREE.ConeGeometry(0.8, 2.5, 4),
        new THREE.MeshStandardMaterial({ color: 0x2a7a2a, roughness: 0.9 })
      );
      leaf.position.set(Math.cos(i * Math.PI / 3), 5, Math.sin(i * Math.PI / 3));
      leaf.rotation.z = Math.PI / 2.5;
      leaf.rotation.y = i * Math.PI / 3;
      g.add(leaf);
    }
    g.position.set(x, 0, z);
    this.scene.add(g);
  }

  buildBuilding(x, z, color) {
    const h = 5 + Math.random() * 10;
    const w = 4 + Math.random() * 4;
    const d = 4 + Math.random() * 4;
    const building = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      new THREE.MeshStandardMaterial({ color, roughness: 0.8 })
    );
    building.position.set(x, h / 2, z);
    this.scene.add(building);

    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(w * 0.8, 2, 4),
      new THREE.MeshStandardMaterial({ color: 0x8b0000, roughness: 0.8 })
    );
    roof.position.set(x, h + 1, z);
    roof.rotation.y = Math.PI / 4;
    this.scene.add(roof);
  }

  setupLights() {
    this.scene.add(new THREE.HemisphereLight(0x88ccff, 0x334422, 1.0));
    const sun = new THREE.DirectionalLight(0xffffcc, 1.5);
    sun.position.set(100, 200, 100);
    this.scene.add(sun);
  }
}
