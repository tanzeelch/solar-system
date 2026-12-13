import * as THREE from 'three';
import type { MoonTexturePreset } from '@/data/moons';

const textureCache = new Map<string, THREE.CanvasTexture>();

function hash2D(x: number, y: number, seed: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

function clamp(v: number, min = 0, max = 255): number {
  return Math.max(min, Math.min(max, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function getOrCreate(key: string, builder: () => THREE.CanvasTexture): THREE.CanvasTexture {
  const existing = textureCache.get(key);
  if (existing) return existing;
  const tex = builder();
  textureCache.set(key, tex);
  return tex;
}

/**
 * Generates a realistic Earth night-side city lights texture (used on a shader
 * shell that only illuminates on the hemisphere facing away from the Sun).
 */
export function createEarthNightLightsTexture(width = 512, height = 256): THREE.CanvasTexture {
  return getOrCreate('earth_night_lights', () => {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, width, height);

      // Major continental urban cluster regions (approximate lon/lat clusters)
      const hubs = [
        // North America East & West
        [0.24, 0.34, 24], [0.28, 0.36, 22], [0.17, 0.36, 16], [0.21, 0.44, 14],
        // South America
        [0.32, 0.62, 16], [0.34, 0.69, 13], [0.29, 0.56, 11],
        // Europe
        [0.50, 0.30, 26], [0.54, 0.32, 22], [0.57, 0.28, 18], [0.48, 0.36, 15],
        // Africa / Middle East
        [0.57, 0.41, 14], [0.54, 0.44, 12], [0.55, 0.66, 12], [0.60, 0.43, 18],
        // India & East Asia
        [0.70, 0.44, 24], [0.73, 0.48, 19], [0.80, 0.37, 26], [0.83, 0.42, 22],
        [0.86, 0.36, 18], [0.77, 0.48, 14],
        // Southeast Asia & Australia
        [0.82, 0.56, 12], [0.89, 0.69, 12], [0.85, 0.72, 10],
      ];

      hubs.forEach(([u, v, count], idx) => {
        for (let i = 0; i < count * 4; i++) {
          const r1 = hash2D(i, idx, 11) - 0.5;
          const r2 = hash2D(i, idx, 29) - 0.5;
          const r3 = hash2D(i, idx, 47);
          const spreadX = 0.065 * (0.35 + r3);
          const spreadY = 0.055 * (0.35 + r3);
          const px = ((u + r1 * spreadX) % 1 + 1) % 1 * width;
          const py = clamp((v + r2 * spreadY) * height, 10, height - 10);
          const size = 0.8 + r3 * 1.9;
          const alpha = 0.35 + r3 * 0.65;
          ctx.fillStyle = r3 > 0.65
            ? `rgba(255, 222, 155, ${alpha.toFixed(2)})`
            : `rgba(255, 178, 92, ${(alpha * 0.85).toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(px, py, size, 0, Math.PI * 2);
          ctx.fill();
        }
      });
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  });
}

/**
 * Generates swirling golden sulfuric cloud bands for Venus.
 */
export function createVenusCloudTexture(width = 512, height = 256): THREE.CanvasTexture {
  return getOrCreate('venus_clouds', () => {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const img = ctx.createImageData(width, height);
      const data = img.data;
      for (let y = 0; y < height; y++) {
        const v = y / height;
        const lat = (v - 0.5) * Math.PI;
        for (let x = 0; x < width; x++) {
          const u = x / width;
          const phi = u * Math.PI * 2;
          const swirl =
            Math.sin(phi * 2.0 + Math.cos(lat * 4.5) * 1.4) * 0.5 +
            Math.sin(lat * 9.0 + phi * 3.0) * 0.3 +
            Math.cos(phi * 5.0 - lat * 12.0) * 0.2;
          const t = Math.max(0, Math.min(1, 0.52 + swirl * 0.48));
          const idx = (y * width + x) * 4;
          data[idx] = clamp(lerp(206, 250, t));
          data[idx + 1] = clamp(lerp(168, 224, t));
          data[idx + 2] = clamp(lerp(105, 168, t));
          data[idx + 3] = clamp(lerp(25, 118, t));
        }
      }
      ctx.putImageData(img, 0, 0);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  });
}

/**
 * Generates wispy high-altitude methane / ammonia cloud bands for gas & ice giants.
 */
export function createGasBandWispTexture(
  key: string,
  colorA: string,
  colorB: string,
  opacity = 0.24,
  width = 512,
  height = 256
): THREE.CanvasTexture {
  return getOrCreate(`gas_wisp_${key}`, () => {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    const [ar, ag, ab] = hexToRgb(colorA);
    const [br, bg, bb] = hexToRgb(colorB);
    if (ctx) {
      const img = ctx.createImageData(width, height);
      const data = img.data;
      for (let y = 0; y < height; y++) {
        const v = y / height;
        const band =
          Math.sin(v * Math.PI * 14) * 0.45 +
          Math.sin(v * Math.PI * 29 + 1.2) * 0.3 +
          Math.cos(v * Math.PI * 7 - 0.5) * 0.25;
        for (let x = 0; x < width; x++) {
          const u = x / width;
          const phi = u * Math.PI * 2;
          const turb =
            Math.sin(phi * 3.0 + band * 2.2) * 0.35 +
            Math.cos(phi * 7.0 - v * 28.0) * 0.2;
          const mix = Math.max(0, Math.min(1, 0.5 + (band + turb) * 0.42));
          const mask = Math.max(0, Math.min(1, (mix - 0.35) * 1.65));
          const idx = (y * width + x) * 4;
          data[idx] = clamp(lerp(ar, br, mix));
          data[idx + 1] = clamp(lerp(ag, bg, mix));
          data[idx + 2] = clamp(lerp(ab, bb, mix));
          data[idx + 3] = clamp(mask * opacity * 255);
        }
      }
      ctx.putImageData(img, 0, 0);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  });
}

/**
 * Generates radial concentric ring textures for Uranus & Neptune's narrow ring systems.
 */
export function createPlanetaryRingTexture(
  key: 'uranus' | 'neptune',
  size = 512
): THREE.CanvasTexture {
  return getOrCreate(`ring_${key}`, () => {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = 32;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const img = ctx.createImageData(size, 32);
      const data = img.data;
      const rings =
        key === 'uranus'
          ? [
              [0.08, 0.025, 0.22],
              [0.20, 0.018, 0.35],
              [0.34, 0.022, 0.28],
              [0.48, 0.03, 0.48],
              [0.64, 0.02, 0.32],
              [0.78, 0.015, 0.25],
              [0.88, 0.045, 0.68], // bright Epsilon ring
            ]
          : [
              [0.18, 0.035, 0.18],
              [0.45, 0.025, 0.22],
              [0.72, 0.04, 0.30], // Le Verrier / Adams arcs
              [0.88, 0.02, 0.16],
            ];
      const baseColor = key === 'uranus' ? [175, 224, 238] : [132, 168, 226];
      for (let x = 0; x < size; x++) {
        const t = x / (size - 1);
        let alpha = 0;
        for (const [pos, width, strength] of rings) {
          const d = Math.abs(t - pos) / width;
          if (d < 1) {
            alpha += Math.cos(d * Math.PI * 0.5) * strength;
          }
        }
        alpha = Math.min(1, alpha);
        for (let y = 0; y < 32; y++) {
          const idx = (y * size + x) * 4;
          data[idx] = baseColor[0];
          data[idx + 1] = baseColor[1];
          data[idx + 2] = baseColor[2];
          data[idx + 3] = Math.round(alpha * 210);
        }
      }
      ctx.putImageData(img, 0, 0);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  });
}

/**
 * Generates a realistic cratered bump map shared across rocky & icy moons.
 */
export function createCraterBumpTexture(
  variant: 'heavy' | 'icy' | 'volcanic' = 'heavy',
  width = 256,
  height = 128
): THREE.CanvasTexture {
  return getOrCreate(`bump_${variant}`, () => {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#808080';
      ctx.fillRect(0, 0, width, height);

      const count = variant === 'heavy' ? 140 : variant === 'icy' ? 65 : 95;
      for (let i = 0; i < count; i++) {
        const cx = hash2D(i, 1, 7) * width;
        const cy = hash2D(i, 2, 13) * height;
        const r = 2 + Math.pow(hash2D(i, 3, 29), 2.2) * (variant === 'heavy' ? 18 : 12);
        const grad = ctx.createRadialGradient(cx, cy, r * 0.1, cx, cy, r);
        grad.addColorStop(0.0, 'rgba(30,30,30,0.65)');
        grad.addColorStop(0.68, 'rgba(55,55,55,0.4)');
        grad.addColorStop(0.86, 'rgba(215,215,215,0.62)');
        grad.addColorStop(1.0, 'rgba(128,128,128,0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.needsUpdate = true;
    return tex;
  });
}

/**
 * Generates bespoke procedural albedo textures for every named moon preset.
 */
export function createMoonAlbedoTexture(
  preset: MoonTexturePreset,
  width = 256,
  height = 128
): THREE.CanvasTexture {
  return getOrCreate(`moon_${preset}`, () => {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');

    if (ctx) {
      const palette: Record<MoonTexturePreset, [string, string, string]> = {
        luna: ['#9a9ea4', '#c5c7cc', '#6f7378'],
        phobos: ['#7b6b5d', '#998777', '#5a4d42'],
        deimos: ['#8f7e6e', '#afa090', '#6d6054'],
        io: ['#e2c84d', '#f5e169', '#c96228'],
        europa: ['#dcd0c0', '#efe8dc', '#9b6e52'],
        ganymede: ['#877f77', '#b9b2a8', '#5c554e'],
        callisto: ['#5a544e', '#827c74', '#3f3b36'],
        amalthea: ['#8b4c3d', '#b86f58', '#5b3128'],
        titan: ['#d19748', '#eab86b', '#b87b34'],
        enceladus: ['#dce7f2', '#f7fbff', '#8fb8d9'],
        iapetus: ['#403934', '#dfd8ce', '#7c6f63'],
        rhea: ['#b2b2ae', '#d9dad6', '#83837f'],
        dione: ['#b8bcc0', '#dfe4ea', '#898e94'],
        tethys: ['#c6c7c3', '#ecece8', '#989994'],
        mimas: ['#b2b0ac', '#d8d6d2', '#7e7c78'],
        hyperion: ['#9d8f7e', '#c6b8a6', '#695d4f'],
        phoebe: ['#4a4643', '#6b6560', '#312e2c'],
        triton: ['#cbb7b0', '#e3d6cf', '#9c837c'],
        miranda: ['#9ea6ae', '#cfd6dc', '#6b727a'],
        ariel: ['#b8bec4', '#dfe4ea', '#848b92'],
        umbriel: ['#5a5e63', '#848990', '#3b3e42'],
        titania: ['#aba39d', '#d0c8c2', '#77706a'],
        oberon: ['#897f7c', '#b3a8a4', '#5c5450'],
        icy_cratered: ['#a6aeb6', '#d2d8de', '#747c84'],
        rocky_dark: ['#5d5a58', '#837f7b', '#3e3b38'],
        rocky_red: ['#7c5c4e', '#a37b69', '#553c32'],
      };

      const [baseHex, highHex, darkHex] = palette[preset];
      const [br, bg, bb] = hexToRgb(baseHex);
      const [hr, hg, hb] = hexToRgb(highHex);
      const [dr, dg, db] = hexToRgb(darkHex);

      // Base noise layer
      const img = ctx.createImageData(width, height);
      const data = img.data;
      for (let y = 0; y < height; y++) {
        const v = y / height;
        for (let x = 0; x < width; x++) {
          const u = x / width;
          const phi = u * Math.PI * 2;
          const theta = v * Math.PI;
          const sx = Math.sin(theta) * Math.cos(phi);
          const sy = Math.cos(theta);
          const sz = Math.sin(theta) * Math.sin(phi);

          const n =
            Math.sin(sx * 4.8 + sz * 3.9) * Math.cos(sy * 5.2 - sx * 2.1) * 0.5 +
            Math.sin(sz * 10.5 - sy * 8.2) * 0.3 +
            Math.cos(sx * 16.0 + sy * 14.0) * 0.2;

          let r = br;
          let g = bg;
          let b = bb;

          if (preset === 'iapetus') {
            // Iconic two-tone yin-yang hemisphere split
            const split = Math.sin(phi) * 0.5 + 0.5 + n * 0.12;
            const t = Math.max(0, Math.min(1, (split - 0.38) * 3.8));
            r = lerp(br, hr, t);
            g = lerp(bg, hg, t);
            b = lerp(bb, hb, t);
          } else if (preset === 'titan') {
            // Soft banded atmospheric haze
            const haze = 0.5 + 0.35 * Math.sin(v * Math.PI * 6) + n * 0.18;
            r = lerp(dr, hr, Math.max(0, Math.min(1, haze)));
            g = lerp(dg, hg, Math.max(0, Math.min(1, haze)));
            b = lerp(db, hb, Math.max(0, Math.min(1, haze)));
          } else {
            const t = Math.max(0, Math.min(1, 0.5 + n * 0.5));
            r = t > 0.5 ? lerp(br, hr, (t - 0.5) * 2) : lerp(dr, br, t * 2);
            g = t > 0.5 ? lerp(bg, hg, (t - 0.5) * 2) : lerp(dg, bg, t * 2);
            b = t > 0.5 ? lerp(bb, hb, (t - 0.5) * 2) : lerp(db, bb, t * 2);
          }

          const idx = (y * width + x) * 4;
          data[idx] = clamp(r);
          data[idx + 1] = clamp(g);
          data[idx + 2] = clamp(b);
          data[idx + 3] = 255;
        }
      }
      ctx.putImageData(img, 0, 0);

      // Distinctive planetary/moon landmarks
      if (preset === 'io') {
        // Dark volcanic paterae & sulfur plumes
        for (let i = 0; i < 42; i++) {
          const px = hash2D(i, 1, 3) * width;
          const py = hash2D(i, 2, 5) * height;
          const rad = 2 + hash2D(i, 3, 9) * 8;
          ctx.fillStyle = i % 3 === 0 ? 'rgba(195, 78, 22, 0.72)' : 'rgba(42, 26, 18, 0.78)';
          ctx.beginPath();
          ctx.arc(px, py, rad * 0.55, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (preset === 'europa' || preset === 'enceladus') {
        // Tectonic ice lineae / Enceladus tiger stripes
        ctx.strokeStyle =
          preset === 'europa' ? 'rgba(148, 92, 62, 0.58)' : 'rgba(105, 168, 222, 0.65)';
        const lineCount = preset === 'europa' ? 38 : 16;
        for (let i = 0; i < lineCount; i++) {
          ctx.lineWidth = preset === 'europa' ? 0.9 + hash2D(i, 4, 1) * 1.4 : 1.2;
          ctx.beginPath();
          const yStart =
            preset === 'enceladus'
              ? height * (0.72 + hash2D(i, 2, 12) * 0.24)
              : hash2D(i, 2, 12) * height;
          const xStart = hash2D(i, 1, 8) * width;
          ctx.moveTo(xStart, yStart);
          ctx.quadraticCurveTo(
            xStart + (hash2D(i, 3, 5) - 0.5) * 90,
            yStart + (hash2D(i, 4, 7) - 0.5) * 35,
            xStart + (hash2D(i, 5, 11) - 0.5) * 150,
            yStart + (hash2D(i, 6, 17) - 0.5) * 55
          );
          ctx.stroke();
        }
      } else if (preset === 'mimas') {
        // Giant Herschel Crater
        const hx = width * 0.36;
        const hy = height * 0.48;
        ctx.fillStyle = 'rgba(72, 70, 68, 0.65)';
        ctx.beginPath();
        ctx.arc(hx, hy, 22, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(235, 232, 228, 0.8)';
        ctx.lineWidth = 2.4;
        ctx.stroke();
        ctx.fillStyle = 'rgba(225, 222, 218, 0.85)';
        ctx.beginPath();
        ctx.arc(hx, hy, 4.5, 0, Math.PI * 2);
        ctx.fill();
      } else if (preset === 'triton') {
        // Dark nitrogen geyser streaks
        ctx.fillStyle = 'rgba(65, 50, 52, 0.45)';
        for (let i = 0; i < 24; i++) {
          const px = hash2D(i, 7, 19) * width;
          const py = height * (0.58 + hash2D(i, 8, 23) * 0.36);
          ctx.beginPath();
          ctx.ellipse(px, py, 10 + hash2D(i, 9, 3) * 12, 2.2, -0.3, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (preset !== 'titan') {
        // Realistic impact craters
        const craterCount = preset === 'callisto' ? 95 : 50;
        for (let i = 0; i < craterCount; i++) {
          const px = hash2D(i, 1, 21) * width;
          const py = hash2D(i, 2, 31) * height;
          const rad = 1.5 + Math.pow(hash2D(i, 3, 41), 2) * 11;
          ctx.fillStyle =
            preset === 'callisto' && i % 4 === 0
              ? 'rgba(218, 212, 200, 0.5)'
              : 'rgba(25, 22, 20, 0.28)';
          ctx.beginPath();
          ctx.arc(px, py, rad, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = 'rgba(240, 238, 232, 0.22)';
          ctx.lineWidth = 0.8;
          ctx.stroke();
        }
      }
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  });
}
