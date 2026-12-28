import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

const ColorGradingShader = {
  uniforms: {
    tDiffuse: { value: null },
    exposure: { value: 1.05 },
    contrast: { value: 1.12 },
    saturation: { value: 1.18 },
    tint: { value: new THREE.Vector3(1.04, 0.99, 0.94) }, // warm sunset
    vignette: { value: 0.38 },
    grain: { value: 0.035 },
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

    float hash(vec2 p) {
      return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
    }

    void main() {
      vec3 col = texture2D(tDiffuse, vUv).rgb;
      col *= exposure;
      col *= tint;

      // contrast
      col = (col - 0.5) * contrast + 0.5;

      // saturation
      float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(vec3(luma), col, saturation);

      // vignette
      vec2 p = vUv - 0.5;
      float vig = smoothstep(0.85, 0.25, length(p));
      col *= mix(1.0, vig, vignette);

      // film grain
      float g = hash(vUv * 512.0 + time) - 0.5;
      col += g * grain;

      gl_FragColor = vec4(max(col, 0.0), 1.0);
    }
  `
};

export class PostProcess {
  constructor(renderer, scene, camera) {
    this.renderer = renderer;
    this.scene = scene;
    this.camera = camera;

    const size = renderer.getDrawingBufferSize(new THREE.Vector2());
    const rt = new THREE.WebGLRenderTarget(size.x, size.y, {
      type: THREE.HalfFloatType,
      samples: 4
    });

    this.composer = new EffectComposer(renderer, rt);

    this.renderPass = new RenderPass(scene, camera);
    this.composer.addPass(this.renderPass);

    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(window.innerWidth, window.innerHeight),
      0.62,   // strength
      0.55,   // radius
      0.82    // threshold
    );
    this.composer.addPass(this.bloomPass);

    this.gradePass = new ShaderPass(ColorGradingShader);
    this.composer.addPass(this.gradePass);

    this.outputPass = new OutputPass();
    this.composer.addPass(this.outputPass);
  }

  resize(w, h) {
    this.composer.setSize(w, h);
    this.bloomPass.setSize(w, h);
  }

  render(dt) {
    this.gradePass.uniforms.time.value += dt * 0.5;
    this.composer.render();
  }
}
