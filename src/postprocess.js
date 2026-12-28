import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';

// ACES tonemap + gamma + color grading + vignette + grain dalam 1 pass
const FinalGradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    exposure: { value: 1.08 },
    contrast: { value: 1.12 },
    saturation: { value: 1.2 },
    tint: { value: new THREE.Vector3(1.04, 0.99, 0.94) },
    vignette: { value: 0.36 },
    grain: { value: 0.03 },
    time: { value: 0 }
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float exposure;
    uniform float contrast;
    uniform float saturation;
    uniform vec3 tint;
    uniform float vignette;
    uniform float grain;
    uniform float time;
    varying vec2 vUv;

    vec3 aces(vec3 x) {
      const float a = 2.51, b = 0.03, c = 2.43, d = 0.59, e = 0.14;
      return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
    }

    float hash(vec2 p) {
      return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
    }

    void main() {
      vec3 col = texture2D(tDiffuse, vUv).rgb;
      col *= exposure;
      col = aces(col);
      col = pow(col, vec3(1.0 / 2.2));
      col *= tint;

      col = (col - 0.5) * contrast + 0.5;

      float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(vec3(luma), col, saturation);

      vec2 p = vUv - 0.5;
      float vig = smoothstep(0.85, 0.25, length(p));
      col *= mix(1.0, vig, vignette);

      float g = hash(vUv * 512.0 + time) - 0.5;
      col += g * grain;

      gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
    }
  `
};

export class PostProcess {
  constructor(renderer, scene, camera) {
    this.renderer = renderer;
    this.scene = scene;
    this.camera = camera;

    // RenderTarget HalfFloat tanpa MSAA (aman di Mali-G57 / Helio G100)
    const size = renderer.getDrawingBufferSize(new THREE.Vector2());
    const rt = new THREE.WebGLRenderTarget(size.x, size.y, {
      type: THREE.HalfFloatType,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
      depthBuffer: true,
      stencilBuffer: false
    });

    this.composer = new EffectComposer(renderer, rt);

    this.renderPass = new RenderPass(scene, camera);
    this.composer.addPass(this.renderPass);

    // Bloom 0.5x resolusi → glow tetap kelihatan, GPU hemat
    const bw = Math.max(1, Math.floor(window.innerWidth * 0.5));
    const bh = Math.max(1, Math.floor(window.innerHeight * 0.5));
    this.bloomPass = new UnrealBloomPass(new THREE.Vector2(bw, bh), 0.62, 0.55, 0.84);
    this.composer.addPass(this.bloomPass);

    this.gradePass = new ShaderPass(FinalGradeShader);
    this.composer.addPass(this.gradePass);

    // Renderer jangan tonemap sendiri (sudah ACES di shader)
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  }

  resize(w, h) {
    if (this.composer) this.composer.setSize(w, h);
    if (this.bloomPass) {
      const bw = Math.max(1, Math.floor(w * 0.5));
      const bh = Math.max(1, Math.floor(h * 0.5));
      this.bloomPass.setSize(bw, bh);
    }
  }

  render(dt) {
    if (!this.composer) return;
    this.gradePass.uniforms.time.value += dt * 0.5;
    this.composer.render();
  }
}
