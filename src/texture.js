import * as THREE from 'three';

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}

export function createAsphaltTexture() {
  const c = makeCanvas(512, 512);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#25272c';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 24000; i++) {
    const x = Math.random() * 512, y = Math.random() * 512;
    const v = 25 + Math.floor(Math.random() * 38);
    ctx.fillStyle = `rgb(${v},${v},${v + 2})`;
    ctx.fillRect(x, y, 2, 2);
  }
  // tire wear strips
  const grad = ctx.createLinearGradient(0, 0, 512, 0);
  grad.addColorStop(0, 'rgba(0,0,0,0.25)');
  grad.addColorStop(0.25, 'rgba(255,255,255,0.03)');
  grad.addColorStop(0.5, 'rgba(0,0,0,0.18)');
  grad.addColorStop(0.75, 'rgba(255,255,255,0.03)');
  grad.addColorStop(1, 'rgba(0,0,0,0.25)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // cracks
  ctx.strokeStyle = 'rgba(8,8,10,0.55)';
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 18; i++) {
    ctx.beginPath();
    let x = Math.random() * 512, y = Math.random() * 512;
    ctx.moveTo(x, y);
    for (let j = 0; j < 8; j++) {
      x += (Math.random() - 0.5) * 34;
      y += (Math.random() - 0.5) * 34;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function createCurbTexture() {
  const c = makeCanvas(128, 128);
  const ctx = c.getContext('2d');
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#e02424' : '#f2f2f2';
    ctx.fillRect(0, i * 32, 128, 32);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSandTexture() {
  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#d9c28c';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 9000; i++) {
    const x = Math.random() * 256, y = Math.random() * 256;
    const d = Math.floor(Math.random() * 40) - 20;
    ctx.fillStyle = `rgb(${212 + d},${190 + d},${138 + d})`;
    ctx.fillRect(x, y, 2, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.repeat.set(60, 60);
  return tex;
}

export function createGrassTexture() {
  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#2e6b2f';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 12000; i++) {
    const x = Math.random() * 256, y = Math.random() * 256;
    const d = Math.floor(Math.random() * 44) - 22;
    ctx.fillStyle = `rgb(${42 + d},${105 + d},${44 + d})`;
    ctx.fillRect(x, y, 2, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.repeat.set(55, 55);
  return tex;
}

export function createWaterNormalTexture() {
  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#8080ff';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 500; i++) {
    const x = Math.random() * 256, y = Math.random() * 256;
    const r = 4 + Math.random() * 16;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(180,180,255,0.55)');
    g.addColorStop(1, 'rgba(80,80,200,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(18, 18);
  return tex;
}

export function createBannerTexture() {
  const c = makeCanvas(1024, 256);
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 1024, 0);
  g.addColorStop(0, '#12091f');
  g.addColorStop(0.5, '#2a0e38');
  g.addColorStop(1, '#12091f');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1024, 256);

  // checkered edges
  for (let x = 0; x < 1024; x += 32) {
    for (let y = 0; y < 32; y += 16) {
      ctx.fillStyle = ((x / 32 + y / 16) % 2 === 0) ? '#fff' : '#111';
      ctx.fillRect(x, y, 32, 16);
      ctx.fillRect(x, 224 + y, 32, 16);
    }
  }
  ctx.fillStyle = '#ff2a2a';
  ctx.font = 'italic 900 76px Arial';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = '#ff2a2a';
  ctx.shadowBlur = 24;
  ctx.fillText('MADURA STREET RACING', 512, 108);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffd000';
  ctx.font = 'italic 700 36px Arial';
  ctx.fillText('SURAMADU COASTAL CIRCUIT', 512, 176);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createRadialParticleTexture(inner = 'rgba(255,255,255,1)', outer = 'rgba(255,255,255,0)') {
  const c = makeCanvas(64, 64);
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  g.addColorStop(0, inner);
  g.addColorStop(1, outer);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  return tex;
}

export function createEnvMapCanvas() {
  const c = makeCanvas(512, 256);
  const ctx = c.getContext('2d');
  // sky gradient (dusk/coastal Madura)
  const sky = ctx.createLinearGradient(0, 0, 0, 256);
  sky.addColorStop(0.0, '#1b3b6e');
  sky.addColorStop(0.35, '#4a6fa5');
  sky.addColorStop(0.52, '#f08a4b');
  sky.addColorStop(0.58, '#ffd08a');
  sky.addColorStop(0.62, '#2f5a4a');
  sky.addColorStop(1.0, '#143028');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 512, 256);

  // sun glow
  const sun = ctx.createRadialGradient(370, 128, 4, 370, 128, 80);
  sun.addColorStop(0, 'rgba(255,250,220,1)');
  sun.addColorStop(0.3, 'rgba(255,200,120,0.7)');
  sun.addColorStop(1, 'rgba(255,150,60,0)');
  ctx.fillStyle = sun;
  ctx.fillRect(250, 20, 240, 220);
  return c;
}
