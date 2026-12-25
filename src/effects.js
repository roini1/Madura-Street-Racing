import * as THREE from 'three';
import { createRadialParticleTexture } from './textures.js';

export class Effects {
  constructor(scene) {
    this.scene = scene;
    this.smokeTex = createRadialParticleTexture('rgba(220,220,220,0.85)', 'rgba(220,220,220,0)');
    this.sparksTex = createRadialParticleTexture('rgba(255,180,60,1)', 'rgba(255,80,0,0)');

    this.particles = [];
    this.poolSize = 90;
    for (let i = 0; i < this.poolSize; i++) {
      const mat = new THREE.SpriteMaterial({
        map: this.smokeTex,
        transparent: true,
        depthWrite: false,
        opacity: 0
      });
      const s = new THREE.Sprite(mat);
      s.visible = false;
      scene.add(s);
      this.particles.push({ sprite: s, life: 0, maxLife: 1, vel: new THREE.Vector3(), grow: 1 });
    }
    this.cursor = 0;
  }

  spawnSmoke(pos, vel, scale = 1.4, life = 0.9, color = null) {
    const p = this.particles[this.cursor];
    this.cursor = (this.cursor + 1) % this.poolSize;
    p.sprite.visible = true;
    p.sprite.position.copy(pos);
    p.sprite.scale.setScalar(scale);
    p.maxLife = life;
    p.life = life;
    p.grow = 1 + scale * 1.8;
    p.vel.copy(vel);
    if (color) p.sprite.material.color.setHex(color);
    else p.sprite.material.color.setHex(0xdddddd);
    p.sprite.material.opacity = 0.65;
  }

  spawnNitroBurst(pos, forward) {
    const p = this.particles[this.cursor];
    this.cursor = (this.cursor + 1) % this.poolSize;
    p.sprite.visible = true;
    p.sprite.material.map = this.sparksTex;
    p.sprite.material.color.setHex(0x55ccff);
    p.sprite.position.copy(pos);
    p.sprite.scale.setScalar(1.0);
    p.maxLife = 0.35;
    p.life = 0.35;
    p.grow = 2.0;
    p.vel.copy(forward).multiplyScalar(-5).add(new THREE.Vector3((Math.random() - 0.5) * 1.5, Math.random() * 1.2, (Math.random() - 0.5) * 1.5));
    p.sprite.material.opacity = 0.9;
  }

  update(dt) {
    for (const p of this.particles) {
      if (p.life <= 0) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.sprite.visible = false;
        p.sprite.material.opacity = 0;
        continue;
      }
      const ratio = p.life / p.maxLife;
      p.sprite.position.addScaledVector(p.vel, dt);
      p.vel.y += 1.2 * dt;
      p.sprite.scale.multiplyScalar(1 + (p.grow - 1) * dt);
      p.sprite.material.opacity = ratio * 0.7;
    }
  }
}
