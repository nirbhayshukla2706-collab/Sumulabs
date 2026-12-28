import * as THREE from 'three';

function finishTex(canvas: HTMLCanvasElement, repeatX = 1, repeatY = 1, srgb = true): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

// Sculpted cerebral cortex folded gyri texture for realistic brain surface
export function createBrainTexture(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#e7a3b1';
  ctx.fillRect(0, 0, 256, 256);

  const b = document.createElement('canvas');
  b.width = 256;
  b.height = 256;
  const bctx = b.getContext('2d')!;
  bctx.fillStyle = '#b0b0b0';
  bctx.fillRect(0, 0, 256, 256);

  ctx.lineCap = 'round';
  bctx.lineCap = 'round';
  for (let i = 0; i < 42; i++) {
    const sx = Math.random() * 256;
    const sy = Math.random() * 256;
    const len = 32 + Math.random() * 48;
    const ang = Math.random() * Math.PI * 2;
    const cx = sx + Math.cos(ang + 0.7) * len * 0.55;
    const cy = sy + Math.sin(ang + 0.7) * len * 0.55;
    const ex = sx + Math.cos(ang) * len;
    const ey = sy + Math.sin(ang) * len;

    // Deep fold shadow (sulcus)
    ctx.strokeStyle = 'rgba(138, 62, 82, 0.58)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.quadraticCurveTo(cx, cy, ex, ey);
    ctx.stroke();

    // Raised fold highlight (gyrus)
    ctx.strokeStyle = 'rgba(250, 208, 218, 0.45)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(sx + 2, sy - 2);
    ctx.quadraticCurveTo(cx + 2, cy - 2, ex + 2, ey - 2);
    ctx.stroke();

    bctx.strokeStyle = '#383838';
    bctx.lineWidth = 7;
    bctx.beginPath();
    bctx.moveTo(sx, sy);
    bctx.quadraticCurveTo(cx, cy, ex, ey);
    bctx.stroke();
  }

  return { map: finishTex(c, 1, 1, true), bumpMap: finishTex(b, 1, 1, false) };
}

// Rich cardiac muscle striations with subtle coronary capillary lines
export function createHeartTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#c82838');
  grad.addColorStop(0.55, '#9d1b2c');
  grad.addColorStop(1, '#6f1422');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Muscle fibers
  for (let i = 0; i < 90; i++) {
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(255,140,145,0.12)' : 'rgba(60,5,15,0.18)';
    ctx.lineWidth = 1.5;
    const x = (i / 90) * 256;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.bezierCurveTo(x + 18, 85, x - 14, 175, x + 6, 256);
    ctx.stroke();
  }

  // Delicate branching coronary vessels
  ctx.strokeStyle = 'rgba(248, 198, 204, 0.42)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(118, 10);
  ctx.quadraticCurveTo(106, 95, 134, 185);
  ctx.stroke();
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(114, 82);
  ctx.quadraticCurveTo(148, 110, 168, 146);
  ctx.moveTo(120, 125);
  ctx.quadraticCurveTo(88, 152, 72, 184);
  ctx.stroke();

  return finishTex(c, 1, 1, true);
}

// Spongy pulmonary alveoli pattern for realistic lung lobes
export function createLungTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#ec98a6');
  grad.addColorStop(1, '#cf6f82');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Polygonal lobule meshwork
  ctx.strokeStyle = 'rgba(130, 52, 68, 0.25)';
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 110; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const r = 8 + Math.random() * 14;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 224, 230, 0.08)';
    ctx.fill();
  }
  return finishTex(c, 1, 1, true);
}

// Smooth organic bark texture for animated tree trunk & roots
export function createBarkTexture(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#6c472f';
  ctx.fillRect(0, 0, 256, 256);

  const b = document.createElement('canvas');
  b.width = 256;
  b.height = 256;
  const bctx = b.getContext('2d')!;
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 85; i++) {
    const x = Math.random() * 256;
    const w = 3 + Math.random() * 7;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(54, 30, 16, 0.45)' : 'rgba(138, 96, 65, 0.35)';
    ctx.fillRect(x, 0, w, 256);

    bctx.fillStyle = i % 2 === 0 ? '#404040' : '#bcbcbc';
    bctx.fillRect(x, 0, w, 256);
  }
  return { map: finishTex(c, 2, 3, true), bumpMap: finishTex(b, 2, 3, false) };
}

// Fresh soil cross-section texture showing dark topsoil, subsoil, and pebbles
export function createSoilCutawayTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#3e2718');
  grad.addColorStop(0.28, '#553621');
  grad.addColorStop(0.68, '#6e472c');
  grad.addColorStop(1, '#493122');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  // Grass root rim along very top
  ctx.fillStyle = '#3f7d20';
  ctx.fillRect(0, 0, 512, 18);

  // Subtle pebbles and moisture flecks
  for (let i = 0; i < 180; i++) {
    const x = Math.random() * 512;
    const y = 24 + Math.random() * 224;
    ctx.fillStyle =
      i % 4 === 0
        ? 'rgba(180, 160, 140, 0.25)'
        : i % 3 === 0
        ? 'rgba(30, 18, 10, 0.3)'
        : 'rgba(120, 82, 54, 0.25)';
    ctx.beginPath();
    ctx.ellipse(x, y, 2 + Math.random() * 6, 1.5 + Math.random() * 3.5, Math.random(), 0, Math.PI * 2);
    ctx.fill();
  }
  return finishTex(c, 1, 1, true);
}
