import * as THREE from 'three';
import { HazardType } from '../types/lab3d';

function configureTex(canvas: HTMLCanvasElement, maxAniso: number): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  return tex;
}

function drawHazardGlyph(ctx: CanvasRenderingContext2D, type: HazardType, cx: number, cy: number, size: number) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = '#0f172a';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = Math.max(3, size * 0.06);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (type === 'corrosive') {
    // Classic twin pouring test-tubes dissolving bar & hand silhouette
    ctx.save();
    ctx.rotate(-0.45);
    ctx.strokeRect(-size * 0.34, -size * 0.38, size * 0.18, size * 0.28);
    ctx.restore();
    ctx.save();
    ctx.rotate(0.45);
    ctx.strokeRect(size * 0.16, -size * 0.38, size * 0.18, size * 0.28);
    ctx.restore();
    // Drops
    ctx.beginPath();
    ctx.arc(-size * 0.14, -size * 0.02, size * 0.04, 0, Math.PI * 2);
    ctx.arc(size * 0.12, -size * 0.04, size * 0.04, 0, Math.PI * 2);
    ctx.arc(size * 0.14, size * 0.08, size * 0.035, 0, Math.PI * 2);
    ctx.fill();
    // Bar & Hand
    ctx.fillRect(-size * 0.36, size * 0.22, size * 0.30, size * 0.09);
    ctx.beginPath();
    ctx.moveTo(size * 0.02, size * 0.24);
    ctx.lineTo(size * 0.38, size * 0.24);
    ctx.lineTo(size * 0.38, size * 0.36);
    ctx.lineTo(size * 0.12, size * 0.36);
    ctx.closePath();
    ctx.fill();
  } else if (type === 'flammable') {
    ctx.beginPath();
    ctx.moveTo(0, -size * 0.36);
    ctx.bezierCurveTo(size * 0.28, -size * 0.05, size * 0.32, size * 0.25, 0, size * 0.32);
    ctx.bezierCurveTo(-size * 0.32, size * 0.25, -size * 0.28, -size * 0.05, 0, -size * 0.36);
    ctx.fill();
    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.arc(0, size * 0.12, size * 0.11, 0, Math.PI * 2);
    ctx.fill();
  } else if (type === 'bio') {
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI * 2) / 3 - Math.PI / 2;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * size * 0.17, Math.sin(a) * size * 0.17, size * 0.15, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.07, 0, Math.PI * 2);
    ctx.fill();
  } else if (type === 'electric') {
    ctx.beginPath();
    ctx.moveTo(size * 0.08, -size * 0.36);
    ctx.lineTo(-size * 0.18, size * 0.04);
    ctx.lineTo(size * 0.02, size * 0.04);
    ctx.lineTo(-size * 0.08, size * 0.36);
    ctx.lineTo(size * 0.2, -size * 0.06);
    ctx.lineTo(0, -size * 0.06);
    ctx.closePath();
    ctx.fill();
  } else if (type === 'toxic') {
    ctx.beginPath();
    ctx.arc(0, -size * 0.06, size * 0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-size * 0.08, -size * 0.08, size * 0.05, 0, Math.PI * 2);
    ctx.arc(size * 0.08, -size * 0.08, size * 0.05, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0f172a';
    ctx.beginPath();
    ctx.moveTo(-size * 0.26, size * 0.18);
    ctx.lineTo(size * 0.26, size * 0.34);
    ctx.moveTo(size * 0.26, size * 0.18);
    ctx.lineTo(-size * 0.26, size * 0.34);
    ctx.stroke();
  } else if (type === 'cosmic') {
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.14, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(0, 0, size * 0.34, size * 0.11, -0.4, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    // Neutral / check mark
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.26, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-size * 0.12, size * 0.02);
    ctx.lineTo(-size * 0.02, size * 0.12);
    ctx.lineTo(size * 0.14, -size * 0.09);
    ctx.stroke();
  }

  ctx.restore();
}

export function createSafetyPosterTexture(
  title: string,
  type: HazardType,
  bgColor: string,
  maxAniso: number
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = bgColor || '#ea7a09';
  ctx.fillRect(0, 0, 512, 512);

  // Heavy black border frame matching industrial ISO lab signage
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 22;
  ctx.strokeRect(20, 20, 472, 472);

  drawHazardGlyph(ctx, type, 256, 224, 300);

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 48px "Outfit", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title.toUpperCase().slice(0, 12), 256, 434);

  return configureTex(c, maxAniso);
}

export function createFlaskLabelTexture(
  formula: string,
  label: string,
  hazardType: HazardType,
  maxAniso: number
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  // Wrap background transparent/white band with front orange hazard patch (matches screenshot!)
  ctx.fillStyle = 'rgba(248,250,252,0.02)';
  ctx.fillRect(0, 0, 512, 256);

  const patchColors: Record<HazardType, string> = {
    corrosive: '#ea7a09',
    flammable: '#f97316',
    bio: '#10b981',
    neutral: '#e2e8f0',
    toxic: '#eab308',
    electric: '#38bdf8',
    cosmic: '#8b5cf6',
  };

  // Center front placard
  ctx.fillStyle = patchColors[hazardType] || '#ea7a09';
  ctx.fillRect(156, 18, 200, 220);
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 10;
  ctx.strokeRect(156, 18, 200, 220);

  drawHazardGlyph(ctx, hazardType, 256, 106, 130);

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 34px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(formula.slice(0, 7), 256, 198);

  ctx.font = 'bold 17px "Outfit", sans-serif';
  ctx.fillText(label.slice(0, 16).toUpperCase(), 256, 224);

  return configureTex(c, maxAniso);
}

export function createBiohazardBinTexture(maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#c81e1e';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle top shading border
  ctx.strokeStyle = '#991b1b';
  ctx.lineWidth = 8;
  ctx.strokeRect(12, 12, 232, 232);

  drawHazardGlyph(ctx, 'bio', 128, 126, 120);

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(36, 198, 92, 34);
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 14px "Outfit", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SIMULAB', 82, 214);
  ctx.fillRect(46, 220, 72, 6);

  return configureTex(c, maxAniso);
}

export function createBeakerGraduationsTexture(maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 512, 256);

  ctx.strokeStyle = 'rgba(255,255,255,0.65)';
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 3;
  ctx.font = 'bold 18px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';

  [50, 100, 150, 200].forEach((ml, i) => {
    const y = 216 - i * 48;
    ctx.beginPath();
    ctx.moveTo(220, y);
    ctx.lineTo(270, y);
    ctx.stroke();
    ctx.fillText(`${ml}`, 278, y + 6);
  });

  return configureTex(c, maxAniso);
}

export function createMeterScreenCanvas() {
  const canvas = document.createElement('canvas');
  canvas.width = 384;
  canvas.height = 256;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return { canvas, texture };
}

export function drawMeterScreen(
  canvas: HTMLCanvasElement,
  texture: THREE.CanvasTexture,
  data: {
    meterLabel: string;
    meterValue: number;
    meterUnit: string;
    secondaryLabel: string;
    secondaryValue: number;
    tertiaryLabel: string;
    tertiaryValue: number;
    tertiaryUnit: string;
    stirrerOn: boolean;
  }
) {
  const ctx = canvas.getContext('2d')!;
  const w = canvas.width;
  const h = canvas.height;

  // Classic crisp lab blue LCD screen matching screenshot
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#0c4a82');
  grad.addColorStop(1, '#08335e');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Inner bezel border
  ctx.strokeStyle = 'rgba(125,211,252,0.45)';
  ctx.lineWidth = 5;
  ctx.strokeRect(8, 8, w - 16, h - 16);

  // Primary readout row
  ctx.fillStyle = '#bae6fd';
  ctx.font = 'bold 42px "Outfit", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(data.meterLabel, 28, 72);

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 62px "JetBrains Mono", monospace';
  ctx.textAlign = 'right';
  const formatted = Number.isInteger(data.meterValue)
    ? `${data.meterValue}`
    : data.meterValue.toFixed(1);
  ctx.fillText(`${formatted}${data.meterUnit}`, w - 28, 74);

  // Divider line
  ctx.strokeStyle = 'rgba(186,230,253,0.3)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(26, 100);
  ctx.lineTo(w - 26, 100);
  ctx.stroke();

  // Secondary readout row
  ctx.fillStyle = '#bae6fd';
  ctx.font = '600 28px "Outfit", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(data.secondaryLabel, 28, 152);
  ctx.fillStyle = '#e0f2fe';
  ctx.font = '600 36px "JetBrains Mono", monospace';
  ctx.textAlign = 'right';
  ctx.fillText(`${Math.round(data.secondaryValue)} ml`, w - 28, 154);

  // Tertiary readout row
  ctx.fillStyle = '#bae6fd';
  ctx.font = '600 28px "Outfit", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(data.tertiaryLabel, 28, 212);
  ctx.fillStyle = '#e0f2fe';
  ctx.font = '600 36px "JetBrains Mono", monospace';
  ctx.textAlign = 'right';
  ctx.fillText(`${Math.round(data.tertiaryValue)} ${data.tertiaryUnit}`, w - 28, 214);

  // Stirrer indicator text
  ctx.fillStyle = data.stirrerOn ? '#4ade80' : '#94a3b8';
  ctx.font = 'bold 16px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  ctx.fillText(data.stirrerOn ? 'MIX: ON' : 'MIX: OFF', 28, 240);

  texture.needsUpdate = true;
}

export function createBenchTexture(hexTint: string, maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = hexTint || '#9aaab5';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle epoxy lab bench speckling
  for (let i = 0; i < 1200; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.05)' : 'rgba(15,23,42,0.06)';
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
  }

  // Vertical counter seam line matching screenshot
  ctx.fillStyle = 'rgba(15,23,42,0.35)';
  ctx.fillRect(190, 0, 4, 512);

  return configureTex(c, maxAniso);
}
