import * as THREE from 'three';

/**
 * Generates procedural anisotropic brush direction map on boot.
 */
export function createAnisotropyTexture(
  mode: 'circular' | 'radial' | 'striped' = 'circular',
  size = 256
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    const imgData = ctx.createImageData(size, size);
    const data = imgData.data;
    const half = size * 0.5;

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const idx = (y * size + x) * 4;
        const dx = (x - half) / half;
        const dy = (y - half) / half;
        const dist = Math.hypot(dx, dy);
        const len = Math.max(0.0001, dist);

        const dirX = mode === 'circular' ? -dy / len : mode === 'radial' ? dx / len : 0.96;
        const dirY = mode === 'circular' ? dx / len : mode === 'radial' ? dy / len : 0.28;

        data[idx] = Math.round(THREE.MathUtils.clamp((dirX * 0.5 + 0.5) * 255, 0, 255));
        data[idx + 1] = Math.round(THREE.MathUtils.clamp((dirY * 0.5 + 0.5) * 255, 0, 255));
        data[idx + 2] = 255;
        data[idx + 3] = 255;
      }
    }
    ctx.putImageData(imgData, 0, 0);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

export type ZoetropeCardStyle =
  | 'crimson'
  | 'ivory'
  | 'cobalt-orb'
  | 'obsidian-grid'
  | 'slate-arc'
  | 'sand-editorial'
  | 'terracotta'
  | 'minimal-light';

export interface CardStyleMeta {
  style: ZoetropeCardStyle;
  accentHex: string;
  label: string;
  subtitle: string;
  specs: string[];
}

export const CARD_STYLE_META: Record<ZoetropeCardStyle, CardStyleMeta> = {
  crimson: {
    style: 'crimson',
    accentHex: '#e63946',
    label: 'Study 01 — Kinetic Form',
    subtitle: 'Visual study slot · Add real projects in src/data/projects.ts',
    specs: ['Procedural WebGL', '60 FPS Budget', 'Real-Time Motion'],
  },
  ivory: {
    style: 'ivory',
    accentHex: '#f58231',
    label: 'Study 02 — Editorial Grid',
    subtitle: 'Visual study slot · Add real projects in src/data/projects.ts',
    specs: ['Swiss Typography', 'Scroll Choreography', 'Responsive Layout'],
  },
  'cobalt-orb': {
    style: 'cobalt-orb',
    accentHex: '#9366ff',
    label: 'Study 03 — Atmospheric Light',
    subtitle: 'Visual study slot · Add real projects in src/data/projects.ts',
    specs: ['PMREM Studio', 'Volumetric Bloom', 'ACES Filmic'],
  },
  'obsidian-grid': {
    style: 'obsidian-grid',
    accentHex: '#3abff8',
    label: 'Study 04 — Spatial Architecture',
    subtitle: 'Visual study slot · Add real projects in src/data/projects.ts',
    specs: ['Curved Cylinder UV', 'Raycasting', 'GLSL Slats'],
  },
  'slate-arc': {
    style: 'slate-arc',
    accentHex: '#38bdf8',
    label: 'Study 05 — Horizon Depth',
    subtitle: 'Visual study slot · Add real projects in src/data/projects.ts',
    specs: ['Depth Fog', 'Camera Dive', 'Inertial Scroll'],
  },
  'sand-editorial': {
    style: 'sand-editorial',
    accentHex: '#f58231',
    label: 'Study 06 — Type Composition',
    subtitle: 'Visual study slot · Add real projects in src/data/projects.ts',
    specs: ['Serif Hierarchy', 'Minimal UI', 'Zero Video Assets'],
  },
  terracotta: {
    style: 'terracotta',
    accentHex: '#fb923c',
    label: 'Study 07 — Warm Surface',
    subtitle: 'Visual study slot · Add real projects in src/data/projects.ts',
    specs: ['Dynamic Canvas', 'Gradient Fields', 'Modular Data'],
  },
  'minimal-light': {
    style: 'minimal-light',
    accentHex: '#e63946',
    label: 'Study 08 — Tactile Interface',
    subtitle: 'Visual study slot · Add real projects in src/data/projects.ts',
    specs: ['Next.js App Router', 'TypeScript', 'Adaptive DPR'],
  },
};

/**
 * Generates the luminous cobalt-to-azure circular floor texture with subtle
 * concentric architectural rings matching the Gyre well floor.
 */
export function createBlueFloorTexture(size = 512): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const c = size * 0.5;
    const grad = ctx.createRadialGradient(c, c, size * 0.015, c, c, c);
    grad.addColorStop(0.0, '#62c2ff');
    grad.addColorStop(0.18, '#2386f2');
    grad.addColorStop(0.52, '#0e4aa6');
    grad.addColorStop(0.84, '#071d48');
    grad.addColorStop(1.0, '#030712');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    // Subtle concentric studio floor rings
    ctx.strokeStyle = 'rgba(130, 200, 255, 0.12)';
    ctx.lineWidth = 1.25;
    for (const rFrac of [0.22, 0.42, 0.64, 0.84]) {
      ctx.beginPath();
      ctx.arc(c, c, c * rFrac, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a soft circular glow sprite texture for floating atmospheric particles.
 */
export function createParticleSpriteTexture(size = 64): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const c = size * 0.5;
    const grad = ctx.createRadialGradient(c, c, 0, c, c, c);
    grad.addColorStop(0, 'rgba(180, 224, 255, 1)');
    grad.addColorStop(0.35, 'rgba(90, 170, 255, 0.45)');
    grad.addColorStop(1, 'rgba(10, 30, 70, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

export interface LiveAnimatedScreen {
  texture: THREE.CanvasTexture;
  draw: (time: number) => void;
  dispose: () => void;
}

/**
 * Creates a live animated procedural screen texture (scrolling UI bands, pulsing
 * orbs, waveforms, moving editorial grids) updated smoothly without video files.
 */
export function createLiveAnimatedScreen(
  style: ZoetropeCardStyle,
  indexLabel: string
): LiveAnimatedScreen {
  const w = 384;
  const h = 240;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;

  const draw = (time: number) => {
    if (!ctx) return;

    if (style === 'crimson') {
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, '#de2144');
      grad.addColorStop(1, '#7d0d22');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      ctx.strokeStyle = 'rgba(255,245,235,0.26)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(16, 16, w - 32, h - 32);

      // Pulsing radial crest
      const pulse = 1 + Math.sin(time * 2.1) * 0.08;
      ctx.fillStyle = '#fff5ec';
      ctx.beginPath();
      ctx.arc(w * 0.5, h * 0.44, 30 * pulse, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#a8132d';
      ctx.font = 'bold 18px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(indexLabel, w * 0.5, h * 0.44 + 6);

      // Animated scroll ticker bar
      const tickerX = ((time * 42) % (w + 140)) - 70;
      ctx.fillStyle = 'rgba(255,245,235,0.88)';
      ctx.font = '600 11px monospace';
      ctx.fillText('KINETIC FORM · SCROLL STUDY', w - tickerX, h * 0.8);
    } else if (style === 'ivory') {
      ctx.fillStyle = '#e8e0d2';
      ctx.fillRect(0, 0, w, h);

      // Scrolling editorial rows inside screen
      const scrollOffset = (time * 24) % 90;
      ctx.save();
      ctx.beginPath();
      ctx.rect(20, 48, w - 40, h - 74);
      ctx.clip();

      for (let row = -1; row < 4; row++) {
        const ry = 56 + row * 54 - scrollOffset * 0.6;
        ctx.fillStyle = '#141418';
        ctx.fillRect(28, ry, (w - 56) * (0.45 + ((row + 3) % 2) * 0.3), 10);
        ctx.fillStyle = '#8b8378';
        ctx.fillRect(28, ry + 18, w - 56, 1.5);
        ctx.fillRect(28, ry + 26, (w - 56) * 0.65, 6);
      }
      ctx.restore();

      ctx.fillStyle = '#141418';
      ctx.font = '600 11px monospace';
      ctx.textAlign = 'left';
      ctx.fillText(`INDEX // ${indexLabel}`, 28, 34);

      ctx.fillStyle = '#d92b1e';
      ctx.beginPath();
      ctx.arc(w - 34, 30, 6, 0, Math.PI * 2);
      ctx.fill();
    } else if (style === 'cobalt-orb') {
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, '#0c182e');
      grad.addColorStop(0.55, '#183862');
      grad.addColorStop(1, '#22507d');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      const ox = w * 0.54 + Math.cos(time * 0.9) * 20;
      const oy = h * 0.46 + Math.sin(time * 1.2) * 10;
      const orb = ctx.createRadialGradient(ox, oy, 6, ox, oy, 78);
      orb.addColorStop(0, '#ffe09c');
      orb.addColorStop(0.45, '#d97a34');
      orb.addColorStop(1, 'rgba(24, 56, 98, 0)');
      ctx.fillStyle = orb;
      ctx.fillRect(0, 0, w, h);

      ctx.save();
      ctx.translate(w * 0.54, h * 0.46);
      ctx.rotate(time * 0.35);
      ctx.strokeStyle = 'rgba(239,233,220,0.34)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(0, 0, 68, 26, -0.2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = 'rgba(239,233,220,0.86)';
      ctx.font = '500 11px monospace';
      ctx.textAlign = 'left';
      ctx.fillText(`OPTICS · ${indexLabel}`, 26, h - 24);
    } else if (style === 'obsidian-grid') {
      ctx.fillStyle = '#0f1219';
      ctx.fillRect(0, 0, w, h);

      const shift = (time * 18) % 32;
      ctx.strokeStyle = 'rgba(130, 185, 255, 0.11)';
      ctx.lineWidth = 1;
      for (let gx = -32 + shift; gx < w; gx += 32) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, h);
        ctx.stroke();
      }
      for (let gy = 0; gy < h; gy += 32) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(w, gy);
        ctx.stroke();
      }

      ctx.strokeStyle = 'rgba(58, 191, 248, 0.65)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(w * 0.5, h * 0.5, 38 + Math.sin(time * 2.0) * 4, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#efe9dc';
      ctx.font = '500 11px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`SPATIAL // ${indexLabel}`, w * 0.5, h * 0.5 + 4);
    } else if (style === 'slate-arc') {
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, '#18384a');
      grad.addColorStop(1, '#0b161f');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Animated horizon wave
      ctx.strokeStyle = 'rgba(120, 210, 240, 0.52)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let x = 24; x <= w - 24; x += 6) {
        const y = h * 0.58 + Math.sin(x * 0.035 + time * 2.4) * 18;
        if (x === 24) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      ctx.fillStyle = '#8ec5ed';
      ctx.font = '600 11px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`DEPTH · ${indexLabel}`, w * 0.5, h * 0.34);
    } else if (style === 'terracotta') {
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, '#29516b');
      grad.addColorStop(0.55, '#c97e48');
      grad.addColorStop(1, '#4c2c1f');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      const slide = Math.sin(time * 1.1) * 14;
      ctx.fillStyle = '#f5ede0';
      ctx.fillRect(32, 34, 68, 4);
      ctx.font = 'bold 22px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('HORIZON', 32 + slide * 0.4, 82);

      ctx.fillStyle = '#e85d22';
      ctx.fillRect(32, 102, 54, 72 + Math.cos(time * 1.6) * 8);
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.font = '600 11px monospace';
      ctx.fillText(`STUDY ${indexLabel}`, 32, h - 24);
    } else if (style === 'minimal-light') {
      ctx.fillStyle = '#f3f1ec';
      ctx.fillRect(0, 0, w, h);

      ctx.fillStyle = '#18181b';
      ctx.font = 'italic 600 24px serif';
      ctx.textAlign = 'left';
      ctx.fillText('Design & Motion', 28, 66);

      const barW = 90 + Math.sin(time * 1.7) * 35;
      ctx.fillStyle = '#d92b1e';
      ctx.fillRect(28, 92, barW, 10);
      ctx.fillStyle = '#183f54';
      ctx.fillRect(28 + barW + 10, 92, 110, 10);

      // Scrolling preview cards
      const cardShift = ((time * 28) % 160);
      ctx.fillStyle = '#e2ddd4';
      ctx.fillRect(28, 122, 140, 74);
      ctx.fillRect(182 - cardShift * 0.15, 122, 140, 74);

      ctx.fillStyle = '#52525b';
      ctx.font = '500 10px monospace';
      ctx.fillText(`FRAME ${indexLabel} / DEMO`, 28, h - 20);
    } else {
      ctx.fillStyle = '#cfc5b4';
      ctx.fillRect(0, 0, w, h);

      ctx.fillStyle = '#1b1a18';
      ctx.fillRect(28, 30, 44 + Math.sin(time * 1.4) * 14, 4);
      ctx.font = 'italic 600 24px serif';
      ctx.textAlign = 'left';
      ctx.fillText('Atelier', 28, 82);

      ctx.fillStyle = '#4c4842';
      ctx.font = '500 11px monospace';
      ctx.fillText(`STUDY ${indexLabel}`, 28, h - 26);
    }

    texture.needsUpdate = true;
  };

  draw(0);

  return {
    texture,
    draw,
    dispose: () => texture.dispose(),
  };
}

/**
 * Builds a true curved cylindrical wall panel (facing inward toward the
 * cylinder's center axis) with clean [0..1] UVs.
 */
export function createCylinderPanelGeometry(
  radius: number,
  height: number,
  arcAngle: number,
  widthSegments = 16
): THREE.BufferGeometry {
  const geo = new THREE.PlaneGeometry(radius * arcAngle, height, widthSegments, 1);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const theta = x / radius;
    const cx = Math.sin(theta) * radius;
    const cz = radius - Math.cos(theta) * radius;
    pos.setXYZ(i, cx, y, cz);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/**
 * Closed perimeter polyline for the glowing colored border around a curved panel.
 */
export function createCylinderPanelBorderGeometry(
  radius: number,
  height: number,
  arcAngle: number,
  widthSegments = 16
): THREE.BufferGeometry {
  const pts: THREE.Vector3[] = [];
  const halfH = height * 0.5 + 0.08;
  const halfA = arcAngle * 0.5 + 0.005;

  for (let i = 0; i <= widthSegments; i++) {
    const theta = -halfA + (i / widthSegments) * (halfA * 2);
    pts.push(
      new THREE.Vector3(
        Math.sin(theta) * radius,
        halfH,
        radius - Math.cos(theta) * radius + 0.04
      )
    );
  }
  for (let i = widthSegments; i >= 0; i--) {
    const theta = -halfA + (i / widthSegments) * (halfA * 2);
    pts.push(
      new THREE.Vector3(
        Math.sin(theta) * radius,
        -halfH,
        radius - Math.cos(theta) * radius + 0.04
      )
    );
  }
  if (pts.length > 0) {
    pts.push(pts[0].clone());
  }

  return new THREE.BufferGeometry().setFromPoints(pts);
}

/**
 * Recursively disposes all geometries, materials, and textures in a Three.js object.
 */
export function disposeObject3D(root: THREE.Object3D): void {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) {
      mesh.geometry.dispose();
    }
    if (mesh.material) {
      const materials = Array.isArray(mesh.material)
        ? mesh.material
        : [mesh.material];
      for (const mat of materials) {
        for (const value of Object.values(mat)) {
          if (value && typeof value === 'object' && 'isTexture' in value) {
            (value as THREE.Texture).dispose();
          }
        }
        mat.dispose();
      }
    }
  });
}
