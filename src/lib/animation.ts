export type AnimationStageId =
  | 'top-down-zoetrope'
  | 'cylinder-dive'
  | 'gallery-orbit'
  | 'landing-reveal'
  | 'showcase-entrance'
  | 'project-browsing'
  | 'about-contact';

export interface AnimationStage {
  id: AnimationStageId;
  label: string;
  phase: 'A' | 'B' | 'C' | 'PORTFOLIO';
  start: number;
  end: number;
}

export const ANIMATION_STAGES: AnimationStage[] = [
  { id: 'top-down-zoetrope', label: 'Top-Down Well', phase: 'A', start: 0.0, end: 0.1 },
  { id: 'cylinder-dive', label: 'Shaft Dive', phase: 'B', start: 0.1, end: 0.34 },
  { id: 'gallery-orbit', label: 'Turning Gallery', phase: 'B', start: 0.34, end: 0.8 },
  { id: 'landing-reveal', label: 'Landing Page', phase: 'C', start: 0.8, end: 0.9 },
  { id: 'showcase-entrance', label: 'Selected Work', phase: 'PORTFOLIO', start: 0.9, end: 0.94 },
  { id: 'project-browsing', label: 'Case Exploration', phase: 'PORTFOLIO', start: 0.94, end: 0.97 },
  { id: 'about-contact', label: 'Practice & Contact', phase: 'PORTFOLIO', start: 0.97, end: 1.0 },
];

export const GALLERY_SLOT_COUNT = 8;
export const GALLERY_START = 0.34;
export const GALLERY_END = 0.80;

export function getScrollProgressForSlot(slotIndex: number): number {
  const clamped = Math.max(0, Math.min(GALLERY_SLOT_COUNT - 1, slotIndex));
  const step = (GALLERY_END - GALLERY_START) / GALLERY_SLOT_COUNT;
  return GALLERY_START + (clamped + 0.5) * step;
}

export interface ScenePose {
  introProgress: number;
  stage: AnimationStage;
  camera: {
    x: number;
    y: number;
    z: number;
    lookAtX: number;
    lookAtY: number;
    lookAtZ: number;
    fov: number;
    rollRad: number;
  };
  gallery: {
    scrollRotation: number;
    counterSpinBlend: number;
    opacity: number;
    floorOpacity: number;
    activeSlotIndex: number;
    galleryUiOpacity: number;
  };
  landingReveal: number;
  navReveal: number;
  inInteractiveGallery: boolean;
  sceneDominance: number;
}

export function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

export function smootherstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * t * (t * (t * 6 - 15) + 10);
}

export function getActiveStage(introProgress: number, pageProgress = 0): AnimationStage {
  const p = introProgress < 0.9 ? introProgress : lerp(0.9, 1.0, pageProgress);
  for (const stage of ANIMATION_STAGES) {
    if (p >= stage.start && p <= stage.end) {
      return stage;
    }
  }
  return ANIMATION_STAGES[ANIMATION_STAGES.length - 1];
}

/**
 * Gyre-calibrated camera & gallery choreography:
 * - 0.00..0.10: Top-down concentric well looking straight down onto blue floor + silhouette
 * - 0.10..0.34: Smooth helical dive into the well down to eye level behind silhouette
 * - 0.34..0.80: Eye-level turning gallery cycling automatically across 8 showcase slots
 * - 0.80..0.96: Smooth pull-out & dissolve into straight Landing Page
 */
export function evaluateScenePose(introProgress: number, postIntroFade = 0): ScenePose {
  const p = clamp01(introProgress);
  const after = clamp01(postIntroFade);
  const stage = getActiveStage(p, after);

  const diveT = smootherstep(0.04, 0.34, p);
  const galleryT = clamp01((p - GALLERY_START) / (GALLERY_END - GALLERY_START));
  const exitT = smootherstep(0.79, 0.94, p);

  const diveArc = Math.sin(diveT * Math.PI);
  const camXBase = diveArc * 3.4;
  const camYBase = lerp(68.0, 3.1, diveT);
  const camZBase = lerp(2.2, 13.6, diveT);

  const lookYBase = lerp(0.2, 5.6, diveT);
  const lookZBase = lerp(0.0, -18.0, diveT);

  const baseFov = lerp(52, 48, diveT) + diveArc * 4.5;
  const rollRad = diveArc * 0.075 * (1 - exitT);

  const camX = lerp(camXBase, 0, exitT);
  const camY = lerp(camYBase, 16.0, exitT);
  const camZ = lerp(camZBase, 24.0, exitT);
  const lookY = lerp(lookYBase, 6.0, exitT);

  const scrollRotation = galleryT * Math.PI * 1.6 + diveT * 0.35;
  const counterSpinBlend = 1 - smoothstep(0.12, 0.34, p);

  const inInteractiveGallery = p >= GALLERY_START && p <= GALLERY_END;
  const activeSlotIndex = inInteractiveGallery
    ? Math.min(GALLERY_SLOT_COUNT - 1, Math.floor(galleryT * GALLERY_SLOT_COUNT))
    : -1;

  const galleryUiOpacity =
    smoothstep(GALLERY_START, GALLERY_START + 0.05, p) *
    (1 - smoothstep(GALLERY_END - 0.04, GALLERY_END, p));

  const galleryOpacity = (1 - exitT * 0.92) * (1 - after);
  const floorOpacity = (1 - exitT * 0.94) * (1 - after);

  const landingReveal = smootherstep(0.82, 0.96, p);
  const navReveal = smootherstep(0.84, 0.95, p);
  const sceneDominance = (1 - exitT * 0.85) * (1 - after * 0.85);

  return {
    introProgress: p,
    stage,
    camera: {
      x: camX,
      y: camY,
      z: camZ,
      lookAtX: 0,
      lookAtY: lookY,
      lookAtZ: lookZBase,
      fov: baseFov,
      rollRad,
    },
    gallery: {
      scrollRotation,
      counterSpinBlend,
      opacity: galleryOpacity,
      floorOpacity,
      activeSlotIndex,
      galleryUiOpacity,
    },
    landingReveal,
    navReveal,
    inInteractiveGallery,
    sceneDominance,
  };
}
