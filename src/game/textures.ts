import * as THREE from 'three';
import { FloorTheme } from './types';

function createTileCanvasTexture(
  drawFn: (ctx: CanvasRenderingContext2D, size: number) => void,
  anisotropy = 4,
  repeat = 1,
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  drawFn(ctx, size);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeat, repeat);
  texture.anisotropy = anisotropy;
  return texture;
}

export function createThemeTextures(
  theme: FloorTheme,
  maxAnisotropy: number,
): {
  floorMap: THREE.CanvasTexture;
  wallMap: THREE.CanvasTexture;
} {
  const aniso = Math.min(8, Math.max(1, maxAnisotropy));

  if (theme === 'douves') {
    const floorMap = createTileCanvasTexture((ctx, s) => {
      ctx.fillStyle = '#333b4d';
      ctx.fillRect(0, 0, s, s);
      // Stone tiles
      const step = s / 2;
      for (let y = 0; y < 2; y++) {
        for (let x = 0; x < 2; x++) {
          ctx.fillStyle = (x + y) % 2 === 0 ? '#3d465c' : '#374054';
          ctx.fillRect(x * step + 4, y * step + 4, step - 8, step - 8);
          ctx.strokeStyle = '#242a38';
          ctx.lineWidth = 4;
          ctx.strokeRect(x * step + 2, y * step + 2, step - 4, step - 4);
        }
      }
      // Subtle chalk flecks
      ctx.fillStyle = 'rgba(226, 232, 240, 0.08)';
      for (let i = 0; i < 40; i++) {
        ctx.fillRect((i * 53) % s, (i * 97) % s, 6, 4);
      }
    }, aniso);

    const wallMap = createTileCanvasTexture((ctx, s) => {
      ctx.fillStyle = '#2a3142';
      ctx.fillRect(0, 0, s, s);
      const rows = 4;
      const rh = s / rows;
      for (let r = 0; r < rows; r++) {
        const offset = (r % 2) * (s / 4);
        for (let c = -1; c < 3; c++) {
          ctx.fillStyle = (r + c) % 2 === 0 ? '#414b63' : '#384157';
          ctx.fillRect(c * (s / 2) + offset + 3, r * rh + 3, s / 2 - 6, rh - 6);
        }
      }
      // Chalk trim stripe
      ctx.fillStyle = '#60a5fa';
      ctx.fillRect(0, s - 18, s, 6);
    }, aniso);

    return { floorMap, wallMap };
  }

  if (theme === 'engrenages') {
    const floorMap = createTileCanvasTexture((ctx, s) => {
      ctx.fillStyle = '#2d231c';
      ctx.fillRect(0, 0, s, s);
      ctx.fillStyle = '#3f3025';
      ctx.fillRect(8, 8, s - 16, s - 16);
      ctx.strokeStyle = '#b45309';
      ctx.lineWidth = 4;
      ctx.strokeRect(12, 12, s - 24, s - 24);
      // Engraved gear ring in center
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.25)';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(s / 2, s / 2, s * 0.24, 0, Math.PI * 2);
      ctx.stroke();
    }, aniso);

    const wallMap = createTileCanvasTexture((ctx, s) => {
      ctx.fillStyle = '#2a2019';
      ctx.fillRect(0, 0, s, s);
      const rows = 4;
      const rh = s / rows;
      for (let r = 0; r < rows; r++) {
        const offset = (r % 2) * (s / 4);
        for (let c = -1; c < 3; c++) {
          ctx.fillStyle = (r + c) % 2 === 0 ? '#4a382b' : '#3d2e23';
          ctx.fillRect(c * (s / 2) + offset + 3, r * rh + 3, s / 2 - 6, rh - 6);
        }
      }
      ctx.fillStyle = '#d97706';
      ctx.fillRect(0, s - 20, s, 8);
    }, aniso);

    return { floorMap, wallMap };
  }

  // Floor 3: agrumes
  const floorMap = createTileCanvasTexture((ctx, s) => {
    ctx.fillStyle = '#263830';
    ctx.fillRect(0, 0, s, s);
    const step = s / 2;
    for (let y = 0; y < 2; y++) {
      for (let x = 0; x < 2; x++) {
        ctx.fillStyle = (x + y) % 2 === 0 ? '#314b3f' : '#2a4136';
        ctx.fillRect(x * step + 5, y * step + 5, step - 10, step - 10);
      }
    }
    // Golden citrus border inlay
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.35)';
    ctx.lineWidth = 4;
    ctx.strokeRect(10, 10, s - 20, s - 20);
  }, aniso);

  const wallMap = createTileCanvasTexture((ctx, s) => {
    ctx.fillStyle = '#22332c';
    ctx.fillRect(0, 0, s, s);
    const rows = 4;
    const rh = s / rows;
    for (let r = 0; r < rows; r++) {
      const offset = (r % 2) * (s / 4);
      for (let c = -1; c < 3; c++) {
        ctx.fillStyle = (r + c) % 2 === 0 ? '#344f43' : '#2b4238';
        ctx.fillRect(c * (s / 2) + offset + 3, r * rh + 3, s / 2 - 6, rh - 6);
      }
    }
    ctx.fillStyle = '#facc15';
    ctx.fillRect(0, s - 18, s, 6);
  }, aniso);

  return { floorMap, wallMap };
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    size * 0.08,
    size / 2,
    size / 2,
    size * 0.48,
  );
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.55)');
  grad.addColorStop(0.6, 'rgba(0, 0, 0, 0.22)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createPromptBillboardTexture(
  title: string,
  subtitle: string,
  accentHex = '#fbbf24',
): THREE.CanvasTexture {
  const w = 512;
  const h = 192;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, w, h);

  // Dark parchment slate plaque
  ctx.fillStyle = 'rgba(18, 22, 34, 0.94)';
  ctx.beginPath();
  ctx.roundRect(12, 14, w - 24, h - 28, 24);
  ctx.fill();

  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 6;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.fillStyle = '#cbd5e1';
  ctx.font = '600 26px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(subtitle, w / 2, 56);

  ctx.fillStyle = '#ffffff';
  ctx.font = '700 58px "JetBrains Mono", monospace';
  ctx.fillText(title, w / 2, 122);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createRuneCrystalTexture(
  valueText: string,
  state: 'default' | 'hover' | 'wrong' = 'default',
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const bg =
    state === 'hover' ? '#b45309' : state === 'wrong' ? '#3f1d2b' : '#182032';
  const border =
    state === 'hover' ? '#fde047' : state === 'wrong' ? '#fb7185' : '#38bdf8';

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = border;
  ctx.lineWidth = 14;
  ctx.strokeRect(12, 12, size - 24, size - 24);

  // Subtle decorative rune diamond at top
  ctx.fillStyle = border;
  ctx.beginPath();
  ctx.moveTo(size / 2, 34);
  ctx.lineTo(size / 2 + 12, 48);
  ctx.lineTo(size / 2, 62);
  ctx.lineTo(size / 2 - 12, 48);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = state === 'wrong' ? '#fda4af' : '#ffffff';
  ctx.font = '700 96px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(valueText, size / 2, size / 2 + 16);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
