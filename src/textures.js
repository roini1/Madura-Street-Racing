import * as THREE from 'three';

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}

function toTex(canvas, repeatX = 1, repeatY = 1, srgb = true) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/* =============== ASPHALT PBR =============== */
export function createAsphaltPBR() {
  const size = 512;

  // ALBEDO
  const cA = makeCanvas(size, size);
  const ctxA = cA.getContext('2d');
  ctxA.fillStyle = '#23262b';
  ctxA.fillRect(0, 0, size, size);
  for (let i = 0; i < 26000; i++) {
    const x = Math.random() * size, y = Math.random() * size;
    const v = 24 + Math.floor(Math.random() * 42);
    ctxA.fillStyle = `rgb(${v},${v},${v + 2})`;
    ctxA.fillRect(x, y, 2, 2);
  }
  const wear = ctxA.createLinearGradient(0, 0, size, 0);
  wear.addColorStop(0, 'rgba(0,0,0,0.25)');
  wear.addColorStop(0.25, 'rgba(255,255,255,0.03)');
  wear.addColorStop(0.5, 'rgba(0,0,0,0.18)');
  wear.addColorStop(0.75, 'rgba(255,255,255,0.03)');
  wear.addColorStop(1, 'rgba(0,0,0,0.25)');
  ctxA.fillStyle = wear;
  ctxA.fillRect(0, 0, size, size);
  ctxA.strokeStyle = 'rgba(8,8,10,0.55)';
  ctxA.lineWidth = 1.2;
  for (let i = 0; i < 18; i++) {
    ctxA.beginPath();
    let x = Math.random() * size, y = Math.random() * size;
    ctxA.moveTo(x, y);
    for (let j = 0; j < 8; j++) {
      x += (Math.random() - 0.5) * 34;
      y += (Math.random() - 0.5) * 34;
      ctxA.lineTo(x, y);
    }
    ctxA.stroke();
  }

  // ROUGHNESS (aspal glossy saat basah, tapi kita bikin agak glossy di jalur ban)
  const cR = makeCanvas(size, size);
  const ctxR = cR.getContext('2d');
  ctxR.fillStyle = '#b8b8b8';
  ctxR.fillRect(0, 0, size, size);
  const rg = ctxR.createLinearGradient(0, 0, size, 0);
  rg.addColorStop(0, 'rgba(255,255,255,0.4)');
  rg.addColorStop(0.25, 'rgba(120,120,120,0.35)');
  rg.addColorStop(0.5, 'rgba(255,255,255,0.5)');
  rg.addColorStop(0.75, 'rgba(120,120,120,0.35)');
  rg.addColorStop(1, 'rgba(255,255,255,0.4)');
  ctxR.fillStyle = rg;
  ctxR.fillRect(0, 0, size, size);
  for (let i = 0; i < 9000; i++) {
    const x = Math.random() * size, y = Math.random() * size;
    const v = 130 + Math.floor(Math.random() * 90);
    ctxR.fillStyle = `rgba(${v},${v},${v},0.4)`;
    ctxR.fillRect(x, y, 3, 3);
  }

  // NORMAL (bump dari noise)
  const cN = makeCanvas(size, size);
  const ctxN = cN.getContext('2d');
  const nImg = ctxN.createImageData(size, size);
  for (let i = 0; i < size * size; i++) {
    const nx = 128 + (Math.random() - 0.5) * 90;
    const ny = 128 + (Math.random() - 0.5) * 90;
    nImg.data[i * 4 + 0] = nx;
    nImg.data[i * 4 + 1] = ny;
    nImg.data[i * 4 + 2] = 240;
    nImg.data[i * 4 + 3] = 255;
  }
  ctxN.putImageData(nImg, 0, 0);

  return {
    map: toTex(cA, 1, 1, true),
    roughnessMap: toTex(cR, 1, 1, false),
    normalMap: toTex(cN, 1, 1, false),
    metalness: 0.12
  };
}

/* =============== CURB PBR =============== */
export function createCurbPBR() {
  const c = makeCanvas(128, 128);
  const ctx = c.getContext('2d');
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#e02424' : '#f2f2f2';
    ctx.fillRect(0, i * 32, 128, 32);
  }
  const r = makeCanvas(128, 128);
  const ctxR = r.getContext('2d');
  ctxR.fillStyle = '#888';
  ctxR.fillRect(0, 0, 128, 128);
  return {
    map: toTex(c, 1, 1, true),
    roughnessMap: toTex(r, 1, 1, false)
  };
}

/* =============== GRASS PBR =============== */
export function createGrassPBR(repeat = 55) {
  const size = 256;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#2e6b2f';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 12000; i++) {
    const x = Math.random() * size, y = Math.random() * size;
    const d = Math.floor(Math.random() * 44) - 22;
    ctx.fillStyle = `rgb(${42 + d},${105 + d},${44 + d})`;
    ctx.fillRect(x, y, 2, 2);
  }
  const n = makeCanvas(size, size);
  const ctxN = n.getContext('2d');
  const img = ctxN.createImageData(size, size);
  for (let i = 0; i < size * size; i++) {
    img.data[i * 4 + 0] = 128 + (Math.random() - 0.5) * 70;
    img.data[i * 4 + 1] = 128 + (Math.random() - 0.5) * 70;
    img.data[i * 4 + 2] = 245;
    img.data[i * 4 + 3] = 255;
  }
  ctxN.putImageData(img, 0, 0);
  return {
    map: toTex(c, repeat, repeat, true),
    normalMap: toTex(n, repeat, repeat, false)
  };
}

/* =============== SAND PBR =============== */
export function createSandPBR(repeat = 60) {
  const size = 256;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#d9c28c';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 9000; i++) {
    const x = Math.random() * size, y = Math.random() * size;
    const d = Math.floor(Math.random() * 40) - 20;
    ctx.fillStyle = `rgb(${212 + d},${190 + d},${138 + d})`;
    ctx.fillRect(x, y, 2, 2);
  }
  const n = makeCanvas(size, size);
  const ctxN = n.getContext('2d');
  const img = ctxN.createImageData(size, size);
  for (let i = 0; i < size * size; i++) {
    img.data[i * 4 + 0] = 128 + (Math.random() - 0.5) * 80;
    img.data[i * 4 + 1] = 128 + (Math.random() - 0.5) * 80;
    img.data[i * 4 + 2] = 240;
    img.data[i * 4 + 3] = 255;
  }
  ctxN.putImageData(img, 0, 0);
  return {
    map: toTex(c, repeat, repeat, true),
    normalMap: toTex(n, repeat, repeat, false)
  };
}

/* =============== WATER NORMAL =============== */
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

/* =============== BANNER =============== */
export function createBannerTexture() {
  const c = makeCanvas(1024, 256);
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 1024, 0);
  g.addColorStop(0, '#12091f');
  g.addColorStop(0.5, '#2a0e38');
  g.addColorStop(1, '#12091f');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1024, 256);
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
  return toTex(c, 1, 1, true);
}

/* =============== PARTICLE =============== */
export function createRadialParticleTexture(inner = 'rgba(255,255,255,1)', outer = 'rgba(255,255,255,0)') {
  const c = makeCanvas(64, 64);
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  g.addColorStop(0, inner);
  g.addColorStop(1, outer);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

/* =============== ENVMAP =============== */
export function createEnvMapCanvas() {
  const c = makeCanvas(512, 256);
  const ctx = c.getContext('2d');
  const sky = ctx.createLinearGradient(0, 0, 0, 256);
  sky.addColorStop(0.0, '#1b3b6e');
  sky.addColorStop(0.35, '#4a6fa5');
  sky.addColorStop(0.52, '#f08a4b');
  sky.addColorStop(0.58, '#ffd08a');
  sky.addColorStop(0.62, '#2f5a4a');
  sky.addColorStop(1.0, '#143028');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 512, 256);

  const sun = ctx.createRadialGradient(370, 128, 4, 370, 128, 80);
  sun.addColorStop(0, 'rgba(255,250,220,1)');
  sun.addColorStop(0.3, 'rgba(255,200,120,0.7)');
  sun.addColorStop(1, 'rgba(255,150,60,0)');
  ctx.fillStyle = sun;
  ctx.fillRect(250, 20, 240, 220);
  return c;
}

/* =============== LIGHT SHAFT TEXTURE (volumetric) =============== */
export function createLightShaftTexture() {
  const c = makeCanvas(128, 256);
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, 'rgba(255,220,160,0.9)');
  g.addColorStop(0.6, 'rgba(255,170,90,0.35)');
  g.addColorStop(1, 'rgba(255,140,60,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 256);
  // ray streak
  const rg = ctx.createLinearGradient(0, 0, 128, 0);
  rg.addColorStop(0, 'rgba(0,0,0,0)');
  rg.addColorStop(0.5, 'rgba(255,255,255,0.35)');
  rg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalCompositeOperation = 'destination-in';
  ctx.fillStyle = rg;
  ctx.fillRect(0, 0, 128, 256);
  return new THREE.CanvasTexture(c);
}
