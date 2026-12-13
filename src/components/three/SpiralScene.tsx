import * as THREE from 'three';
import {
  CARD_STYLE_META,
  createBlueFloorTexture,
  createCylinderPanelGeometry,
  createLiveAnimatedScreen,
  createParticleSpriteTexture,
  type LiveAnimatedScreen,
  type ZoetropeCardStyle,
} from '@/lib/three-utils';
import { GALLERY_SLOT_COUNT, type ScenePose } from '@/lib/animation';
import type { Project } from '@/data/projects';

export interface SelectedCardInfo {
  id: string;
  slotIndex: number;
  title: string;
  subtitle: string;
  accentHex: string;
  specs: string[];
  slug?: string;
  url?: string;
}

export interface SpiralRig {
  group: THREE.Group;
  pickables: THREE.Mesh[];
  slotInfos: SelectedCardInfo[];
  selectCardByMesh: (mesh: THREE.Object3D | null) => SelectedCardInfo | null;
  flipActiveCard: () => boolean;
  clearManualSelection: () => void;
  setHoveredMesh: (mesh: THREE.Object3D | null) => void;
  update: (
    pose: ScenePose,
    camera: THREE.Camera,
    dt: number,
    time: number,
    reducedMotion: boolean
  ) => void;
  dispose: () => void;
}

/**
 * 6 stacked uniform-radius cylindrical tiers (10 panels per tier = 60 total)
 * creating the deep concentric well look from above and enveloping 360° walls inside.
 */
const TIER_CONFIGS = [
  { y: 2.8, radius: 22.8, height: 4.8, count: 10, phase: 0.0 },
  { y: 8.1, radius: 22.8, height: 4.8, count: 10, phase: Math.PI / 10 },
  { y: 13.4, radius: 22.8, height: 4.8, count: 10, phase: 0.0 },
  { y: 18.7, radius: 22.8, height: 4.8, count: 10, phase: Math.PI / 10 },
  { y: 24.0, radius: 22.8, height: 4.8, count: 10, phase: 0.0 },
  { y: 29.3, radius: 22.8, height: 4.8, count: 10, phase: Math.PI / 10 },
];

const CARD_STYLES: ZoetropeCardStyle[] = [
  'crimson',
  'ivory',
  'cobalt-orb',
  'terracotta',
  'minimal-light',
  'obsidian-grid',
  'slate-arc',
  'sand-editorial',
];

const ROUNDED_SCREEN_VERT = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

/**
 * Renders curved glass display panels with:
 * - Crisp SDF anti-aliased rounded corners
 * - Subtle screen surface sheen
 * - 12-column vertical slatted shutter wipe when pulled forward
 * - Glowing colored rounded-rectangle border when active or hovered
 */
const ROUNDED_SCREEN_FRAG = `
  uniform sampler2D uMap;
  uniform sampler2D uBackMap;
  uniform float uOpacity;
  uniform float uShutter;
  uniform float uHover;
  uniform float uActive;
  uniform vec3 uAccent;
  varying vec2 vUv;

  float sdRoundedRect(vec2 p, vec2 b, float r) {
    vec2 q = abs(p) - b + r;
    return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - r;
  }

  void main() {
    vec2 p = vUv - 0.5;
    float aspect = 1.6;
    vec2 pAspect = vec2(p.x * aspect, p.y);
    float d = sdRoundedRect(pAspect, vec2(0.49 * aspect, 0.485), 0.055);

    // Smooth anti-aliased rounded-corner cutout
    float alphaMask = 1.0 - smoothstep(-0.008, 0.008, d);
    if (alphaMask < 0.01) discard;

    vec2 frontUv = vUv;
    vec2 backUv = vec2(1.0 - vUv.x, vUv.y);
    vec4 texCol = gl_FrontFacing ? texture2D(uMap, frontUv) : texture2D(uBackMap, backUv);

    // 12-column vertical slatted blind wipe
    float cols = 12.0;
    float colIdx = floor(vUv.x * cols);
    float localX = fract(vUv.x * cols);
    float stagger = colIdx / cols;

    float wipeWave = sin(clamp(uShutter, 0.0, 1.0) * 3.14159265);
    float colGate = smoothstep(stagger * 0.45, stagger * 0.45 + 0.55, uShutter);
    float slatCut = wipeWave * (0.35 + 0.65 * (1.0 - abs(localX - 0.5) * 2.0));
    float barMask = smoothstep(0.18, 0.85, slatCut * (1.0 - colGate * 0.25));

    vec3 shutterColor = mix(vec3(0.03, 0.04, 0.07), uAccent * 0.35, 0.25);
    vec3 finalRgb = mix(texCol.rgb, shutterColor, barMask * 0.92);

    // Subtle glass sheen across curved screen
    float sheen = smoothstep(0.55, -0.4, p.x + p.y * 0.6) * 0.045;
    finalRgb += vec3(sheen);

    // Glowing colored rounded perimeter border when active or hovered
    float borderBand = 1.0 - smoothstep(0.0, 0.022, abs(d + 0.012));
    float borderStrength = max(uActive * 1.15, uHover * 0.65);
    finalRgb = mix(finalRgb, uAccent * 1.35, borderBand * clamp(borderStrength, 0.0, 1.0));

    // Faint dark hairline frame on resting cards
    float restingEdge = (1.0 - smoothstep(0.0, 0.01, abs(d + 0.006))) * (1.0 - clamp(borderStrength, 0.0, 1.0));
    finalRgb = mix(finalRgb, vec3(0.18, 0.22, 0.3), restingEdge * 0.45);

    gl_FragColor = vec4(finalRgb, uOpacity * alphaMask);
  }
`;

function createCardBackTexture(
  title: string,
  subtitle: string,
  specs: string[],
  accentHex: string
): THREE.CanvasTexture {
  const w = 384;
  const h = 240;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#070a12';
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 2;
    ctx.strokeRect(14, 14, w - 28, h - 28);

    ctx.fillStyle = accentHex;
    ctx.font = '600 10px monospace';
    ctx.fillText('ARCHITECTURE & SPECS', 28, 42);

    ctx.fillStyle = '#efe9dc';
    ctx.font = '600 20px serif';
    ctx.fillText(title, 28, 72);

    ctx.fillStyle = '#928d84';
    ctx.font = '400 11px sans-serif';
    ctx.fillText(subtitle.slice(0, 48), 28, 96);

    ctx.fillStyle = 'rgba(239,233,220,0.12)';
    ctx.fillRect(28, 114, w - 56, 1);

    specs.forEach((s, idx) => {
      ctx.fillStyle = '#efe9dc';
      ctx.font = '500 11px monospace';
      ctx.fillText(`0${idx + 1} / ${s}`, 28, 144 + idx * 24);
    });
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

interface CardNode {
  id: string;
  mesh: THREE.Mesh;
  material: THREE.ShaderMaterial;
  homePos: THREE.Vector3;
  homeQuat: THREE.Quaternion;
  info: SelectedCardInfo;
  pullFactor: number;
  hoverFactor: number;
  shutterPhase: number;
  flipTarget: number;
  flipFactor: number;
}

export function createSpiralScene(
  isMobile: boolean,
  projects: Project[]
): SpiralRig {
  const group = new THREE.Group();
  group.name = 'GyreWellGallery';

  const wallGroup = new THREE.Group();
  group.add(wallGroup);

  const tierGroups: THREE.Group[] = [];
  const allGeos: THREE.BufferGeometry[] = [];
  const allMats: THREE.Material[] = [];
  const allTexs: THREE.Texture[] = [];
  const liveScreens: LiveAnimatedScreen[] = [];

  // 1. Glowing cobalt-blue circular floor at y = 0
  const floorTex = createBlueFloorTexture(512);
  allTexs.push(floorTex);
  const floorGeo = new THREE.CircleGeometry(23.5, isMobile ? 64 : 96);
  floorGeo.rotateX(-Math.PI * 0.5);
  allGeos.push(floorGeo);

  const floorMat = new THREE.MeshBasicMaterial({
    map: floorTex,
    transparent: true,
    opacity: 1,
  });
  allMats.push(floorMat);
  const floorMesh = new THREE.Mesh(floorGeo, floorMat);
  floorMesh.position.y = 0;
  group.add(floorMesh);

  // Subtle floor outer rim light
  const rimGeo = new THREE.RingGeometry(22.6, 23.2, isMobile ? 64 : 96);
  rimGeo.rotateX(-Math.PI * 0.5);
  allGeos.push(rimGeo);
  const rimMat = new THREE.MeshBasicMaterial({
    color: '#3492ff',
    transparent: true,
    opacity: 0.35,
  });
  allMats.push(rimMat);
  const rimMesh = new THREE.Mesh(rimGeo, rimMat);
  rimMesh.position.y = 0.02;
  group.add(rimMesh);

  // 2. Coat-clad walking silhouette figure + crisp diagonal floor shadow
  const figureGroup = new THREE.Group();
  figureGroup.position.set(0, 0.03, -1.8);

  const silMat = new THREE.MeshPhysicalMaterial({
    color: '#060913',
    roughness: 0.45,
    metalness: 0.25,
    clearcoat: 0.35,
    transparent: true,
    opacity: 0.98,
  });
  allMats.push(silMat);

  // Flared trench-coat lower skirt + upper torso + head + animated legs
  const coatGeo = new THREE.CylinderGeometry(0.32, 0.58, 1.9, 14);
  const torsoGeo = new THREE.CapsuleGeometry(0.28, 0.85, 6, 12);
  const headGeo = new THREE.SphereGeometry(0.22, 14, 12);
  const legGeo = new THREE.CylinderGeometry(0.11, 0.09, 1.15, 10);
  const shadowGeo = new THREE.PlaneGeometry(0.95, 6.2);
  shadowGeo.rotateX(-Math.PI * 0.5);
  allGeos.push(coatGeo, torsoGeo, headGeo, legGeo, shadowGeo);

  const coat = new THREE.Mesh(coatGeo, silMat);
  coat.position.y = 1.65;
  const torso = new THREE.Mesh(torsoGeo, silMat);
  torso.position.y = 2.55;
  const head = new THREE.Mesh(headGeo, silMat);
  head.position.y = 3.38;

  const legL = new THREE.Mesh(legGeo, silMat);
  legL.position.set(-0.15, 0.58, 0);
  const legR = new THREE.Mesh(legGeo, silMat);
  legR.position.set(0.15, 0.58, 0);

  const shadowMat = new THREE.MeshBasicMaterial({
    color: '#020612',
    transparent: true,
    opacity: 0.56,
    depthWrite: false,
  });
  allMats.push(shadowMat);
  const floorShadow = new THREE.Mesh(shadowGeo, shadowMat);
  floorShadow.position.set(1.25, 0.02, 2.5);
  floorShadow.rotation.y = -0.45;

  figureGroup.add(coat, torso, head, legL, legR, floorShadow);
  group.add(figureGroup);

  // 3. Atmospheric floating light motes inside the shaft
  const particleCount = isMobile ? 85 : 165;
  const pPositions = new Float32Array(particleCount * 3);
  const pSpeeds = new Float32Array(particleCount);
  let seed = 4219;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < particleCount; i++) {
    const angle = rand() * Math.PI * 2;
    const rad = 2.5 + rand() * 17.5;
    pPositions[i * 3] = Math.cos(angle) * rad;
    pPositions[i * 3 + 1] = 1 + rand() * 34;
    pPositions[i * 3 + 2] = Math.sin(angle) * rad;
    pSpeeds[i] = 0.35 + rand() * 0.75;
  }
  const particleGeo = new THREE.BufferGeometry();
  particleGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
  allGeos.push(particleGeo);

  const spriteTex = createParticleSpriteTexture(64);
  allTexs.push(spriteTex);
  const particleMat = new THREE.PointsMaterial({
    map: spriteTex,
    size: 0.5,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  allMats.push(particleMat);
  const particles = new THREE.Points(particleGeo, particleMat);
  group.add(particles);

  // 4. Live animated screen textures + back-face textures
  const styleScreens = new Map<ZoetropeCardStyle, LiveAnimatedScreen>();
  const styleBackTextures = new Map<ZoetropeCardStyle, THREE.CanvasTexture>();
  CARD_STYLES.forEach((style, idx) => {
    const screen = createLiveAnimatedScreen(style, String(idx + 1).padStart(2, '0'));
    styleScreens.set(style, screen);
    liveScreens.push(screen);

    const meta = CARD_STYLE_META[style];
    const backTex = createCardBackTexture(
      meta.label,
      meta.subtitle,
      meta.specs,
      meta.accentHex
    );
    styleBackTextures.set(style, backTex);
    allTexs.push(backTex);
  });

  // 5. Build curved cylindrical wall panels across 6 tiers
  const cardNodes: CardNode[] = [];
  const pickables: THREE.Mesh[] = [];
  const loader = new THREE.TextureLoader();

  // Map 8 showcase slots onto middle eye-level tiers (tiers 0, 1, 2)
  const slotCardIndices: number[] = [];
  const slotInfos: SelectedCardInfo[] = [];

  for (let s = 0; s < GALLERY_SLOT_COUNT; s++) {
    const style = CARD_STYLES[s % CARD_STYLES.length];
    const meta = CARD_STYLE_META[style];
    const realProject = projects.length > 0 ? projects[s % projects.length] : null;
    slotInfos.push(
      realProject
        ? {
            id: `slot-${s}`,
            slotIndex: s,
            title: realProject.title,
            subtitle: `${realProject.category} · ${realProject.year}`,
            accentHex: meta.accentHex,
            specs: realProject.technologies,
            slug: realProject.slug,
            url: realProject.url,
          }
        : {
            id: `slot-${s}`,
            slotIndex: s,
            title: meta.label,
            subtitle: meta.subtitle,
            accentHex: meta.accentHex,
            specs: meta.specs,
          }
    );
  }

  TIER_CONFIGS.forEach((tier, tierIdx) => {
    const tierGroup = new THREE.Group();
    wallGroup.add(tierGroup);
    tierGroups.push(tierGroup);

    const angularPitch = (Math.PI * 2) / tier.count;
    const arcSpan = angularPitch * 0.9;

    const panelGeo = createCylinderPanelGeometry(
      tier.radius,
      tier.height,
      arcSpan,
      isMobile ? 10 : 16
    );
    allGeos.push(panelGeo);

    for (let i = 0; i < tier.count; i++) {
      const globalIdx = tierIdx * tier.count + i;
      const slotIdx = (globalIdx + tierIdx * 2) % GALLERY_SLOT_COUNT;
      const style = CARD_STYLES[slotIdx];
      const meta = CARD_STYLE_META[style];
      const realProject = projects.length > 0 ? projects[slotIdx % projects.length] : null;

      let frontTex: THREE.Texture = styleScreens.get(style)!.texture;
      let backTex: THREE.Texture = styleBackTextures.get(style)!;

      if (realProject) {
        if (realProject.thumbnail?.src) {
          const pTex = loader.load(realProject.thumbnail.src);
          pTex.colorSpace = THREE.SRGBColorSpace;
          frontTex = pTex;
          allTexs.push(pTex);
        }
        const pBack = createCardBackTexture(
          realProject.title,
          `${realProject.category} · ${realProject.year}`,
          realProject.technologies.slice(0, 3),
          meta.accentHex
        );
        backTex = pBack;
        allTexs.push(pBack);
      }

      const accentCol = new THREE.Color(meta.accentHex);

      const mat = new THREE.ShaderMaterial({
        uniforms: {
          uMap: { value: frontTex },
          uBackMap: { value: backTex },
          uOpacity: { value: 1 },
          uShutter: { value: 0 },
          uHover: { value: 0 },
          uActive: { value: 0 },
          uAccent: { value: accentCol },
        },
        vertexShader: ROUNDED_SCREEN_VERT,
        fragmentShader: ROUNDED_SCREEN_FRAG,
        side: THREE.DoubleSide,
        transparent: true,
      });
      allMats.push(mat);

      const mesh = new THREE.Mesh(panelGeo, mat);
      const theta = i * angularPitch + tier.phase;

      const hx = Math.sin(theta) * tier.radius;
      const hz = -Math.cos(theta) * tier.radius;
      mesh.position.set(hx, tier.y, hz);
      mesh.rotation.y = -theta;

      const homePos = mesh.position.clone();
      const homeQuat = mesh.quaternion.clone();

      const info: SelectedCardInfo = {
        ...slotInfos[slotIdx],
        id: `card-${tierIdx}-${i}`,
      };

      const nodeIdx = cardNodes.length;
      mesh.userData.cardIndex = nodeIdx;
      tierGroup.add(mesh);
      pickables.push(mesh);

      // Register one representative eye-level card (tier 1) for each of the 8 scroll slots
      if (tierIdx === 1 && i < GALLERY_SLOT_COUNT) {
        slotCardIndices[i] = nodeIdx;
      }

      cardNodes.push({
        id: info.id,
        mesh,
        material: mat,
        homePos,
        homeQuat,
        info,
        pullFactor: 0,
        hoverFactor: 0,
        shutterPhase: 0,
        flipTarget: 0,
        flipFactor: 0,
      });
    }
  });

  let manualSelectedIndex = -1;
  let lastAutoSlot = -1;
  let hoveredIndex = -1;
  let screenCursor = 0;

  const selectCardByMesh = (mesh: THREE.Object3D | null): SelectedCardInfo | null => {
    if (!mesh) {
      manualSelectedIndex = -1;
      return null;
    }
    const idx = mesh.userData.cardIndex;
    if (typeof idx !== 'number' || !cardNodes[idx]) {
      manualSelectedIndex = -1;
      return null;
    }
    if (manualSelectedIndex === idx) {
      manualSelectedIndex = -1;
      return null;
    }
    if (manualSelectedIndex !== -1 && cardNodes[manualSelectedIndex]) {
      cardNodes[manualSelectedIndex].flipTarget = 0;
    }
    manualSelectedIndex = idx;
    cardNodes[idx].shutterPhase = 0;
    cardNodes[idx].flipTarget = 0;
    return cardNodes[idx].info;
  };

  const flipActiveCard = (): boolean => {
    const activeIdx =
      manualSelectedIndex !== -1
        ? manualSelectedIndex
        : lastAutoSlot >= 0
          ? (slotCardIndices[lastAutoSlot] ?? -1)
          : -1;
    if (activeIdx === -1 || !cardNodes[activeIdx]) return false;
    cardNodes[activeIdx].flipTarget = cardNodes[activeIdx].flipTarget === 0 ? 1 : 0;
    return true;
  };

  const clearManualSelection = () => {
    if (manualSelectedIndex !== -1 && cardNodes[manualSelectedIndex]) {
      cardNodes[manualSelectedIndex].flipTarget = 0;
    }
    manualSelectedIndex = -1;
  };

  const setHoveredMesh = (mesh: THREE.Object3D | null) => {
    const idx = mesh?.userData?.cardIndex;
    hoveredIndex = typeof idx === 'number' ? idx : -1;
  };

  const camWorldPos = new THREE.Vector3();
  const camForward = new THREE.Vector3();
  const targetWorldPos = new THREE.Vector3();
  const targetLocalPos = new THREE.Vector3();
  const targetWorldQuat = new THREE.Quaternion();
  const parentWorldQuatInv = new THREE.Quaternion();
  const flipQuat = new THREE.Quaternion();
  const tiltQuat = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.04, 0, 0));
  const hoverPos = new THREE.Vector3();
  const dirIn = new THREE.Vector3();

  const update = (
    pose: ScenePose,
    camera: THREE.Camera,
    dt: number,
    time: number,
    reducedMotion: boolean
  ) => {
    const baseOp = pose.gallery.opacity;
    floorMat.opacity = pose.gallery.floorOpacity;
    rimMat.opacity = pose.gallery.floorOpacity * 0.38;
    silMat.opacity = pose.gallery.floorOpacity * 0.98;
    shadowMat.opacity = pose.gallery.floorOpacity * 0.56;
    particleMat.opacity = pose.gallery.floorOpacity * 0.42;

    if (!pose.inInteractiveGallery) {
      if (manualSelectedIndex !== -1) clearManualSelection();
      if (lastAutoSlot !== -1 && slotCardIndices[lastAutoSlot] !== undefined) {
        cardNodes[slotCardIndices[lastAutoSlot]].flipTarget = 0;
      }
      lastAutoSlot = -1;
    } else if (pose.gallery.activeSlotIndex !== lastAutoSlot) {
      // Trigger shutter wipe on newly scrolled-in auto slot
      lastAutoSlot = pose.gallery.activeSlotIndex;
      const autoIdx = slotCardIndices[lastAutoSlot];
      if (typeof autoIdx === 'number' && cardNodes[autoIdx]) {
        cardNodes[autoIdx].shutterPhase = 0;
        cardNodes[autoIdx].flipTarget = 0;
      }
    }

    // Determine which single card is currently showcased in the foreground frame
    const activeIndex = pose.inInteractiveGallery
      ? manualSelectedIndex !== -1
        ? manualSelectedIndex
        : lastAutoSlot >= 0
          ? (slotCardIndices[lastAutoSlot] ?? -1)
          : -1
      : -1;

    // Live animated screens + walking silhouette + drifting shaft motes
    if (!reducedMotion && baseOp > 0.05) {
      for (let k = 0; k < 2; k++) {
        liveScreens[screenCursor % liveScreens.length].draw(time);
        screenCursor++;
      }

      // Subtle walking stride & coat sway on the central silhouette
      const stride = Math.sin(time * 2.2 + pose.gallery.scrollRotation * 2.0);
      legL.rotation.x = stride * 0.24;
      legR.rotation.x = -stride * 0.24;
      figureGroup.rotation.y = Math.sin(time * 0.35) * 0.22;

      const pAttr = particleGeo.getAttribute('position') as THREE.BufferAttribute;
      const pArr = pAttr.array as Float32Array;
      for (let i = 0; i < particleCount; i++) {
        pArr[i * 3 + 1] += pSpeeds[i] * dt;
        if (pArr[i * 3 + 1] > 35) pArr[i * 3 + 1] = 1;
      }
      pAttr.needsUpdate = true;
    }

    const ambientSpin = reducedMotion ? 0 : time * 0.032;
    wallGroup.rotation.y = pose.gallery.scrollRotation + ambientSpin;

    tierGroups.forEach((tg, tIdx) => {
      const dir = tIdx % 2 === 0 ? 1 : -1;
      const offsetSpin = (reducedMotion ? 0 : time * 0.025 * dir) * pose.gallery.counterSpinBlend;
      tg.rotation.y = offsetSpin;
    });

    wallGroup.updateMatrixWorld(true);

    // Hero card floats centered right above the walking silhouette's head (matching Gyre)
    camera.getWorldPosition(camWorldPos);
    camera.getWorldDirection(camForward);
    targetWorldPos.copy(camWorldPos).addScaledVector(camForward, 13.8);
    targetWorldPos.y = 5.65;

    const smooth = reducedMotion ? 1 : 1 - Math.exp(-8.5 * Math.min(dt, 0.05));

    for (let i = 0; i < cardNodes.length; i++) {
      const node = cardNodes[i];
      const isActive = i === activeIndex;
      const isHovered = i === hoveredIndex && pose.inInteractiveGallery && !isActive;

      node.pullFactor += ((isActive ? 1 : 0) - node.pullFactor) * smooth;
      node.hoverFactor += ((isHovered ? 1 : 0) - node.hoverFactor) * smooth;
      node.flipFactor += (node.flipTarget - node.flipFactor) * smooth;

      if (isActive) {
        node.shutterPhase = Math.min(1, node.shutterPhase + dt * 1.6);
      } else {
        node.shutterPhase = Math.max(0, node.shutterPhase - dt * 2.5);
      }

      if (node.pullFactor > 0.002) {
        const parentObj = node.mesh.parent!;
        parentObj.getWorldQuaternion(parentWorldQuatInv).invert();

        targetLocalPos.copy(targetWorldPos);
        parentObj.worldToLocal(targetLocalPos);

        flipQuat.setFromAxisAngle(new THREE.Vector3(0, 1, 0), node.flipFactor * Math.PI);

        targetWorldQuat
          .copy(parentWorldQuatInv)
          .multiply(camera.quaternion)
          .multiply(tiltQuat)
          .multiply(flipQuat);

        node.mesh.position.lerpVectors(node.homePos, targetLocalPos, node.pullFactor);
        node.mesh.quaternion.slerpQuaternions(node.homeQuat, targetWorldQuat, node.pullFactor);
        node.mesh.scale.setScalar(THREE.MathUtils.lerp(1.0, 1.05, node.pullFactor));
        node.mesh.renderOrder = 10;
      } else if (node.hoverFactor > 0.005) {
        dirIn.set(-node.homePos.x, 0, -node.homePos.z).normalize();
        hoverPos.copy(node.homePos).addScaledVector(dirIn, node.hoverFactor * 0.85);
        node.mesh.position.copy(hoverPos);
        node.mesh.quaternion.copy(node.homeQuat);
        node.mesh.scale.setScalar(1 + node.hoverFactor * 0.025);
        node.mesh.renderOrder = 2;
      } else {
        node.mesh.position.copy(node.homePos);
        node.mesh.quaternion.copy(node.homeQuat);
        node.mesh.scale.setScalar(1);
        node.mesh.renderOrder = 0;
      }

      node.material.uniforms.uOpacity.value = baseOp;
      node.material.uniforms.uShutter.value = node.shutterPhase;
      node.material.uniforms.uHover.value = node.hoverFactor;
      node.material.uniforms.uActive.value = node.pullFactor;
    }
  };

  return {
    group,
    pickables,
    slotInfos,
    selectCardByMesh,
    flipActiveCard,
    clearManualSelection,
    setHoveredMesh,
    update,
    dispose: () => {
      for (const s of liveScreens) s.dispose();
      for (const g of allGeos) g.dispose();
      for (const t of allTexs) t.dispose();
      for (const m of allMats) m.dispose();
    },
  };
}
