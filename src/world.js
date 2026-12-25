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
    for (let i = 0; i <
