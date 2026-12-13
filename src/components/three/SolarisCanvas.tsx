'use client';

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import gsap from 'gsap';

import {
  CELESTIAL_ASSETS,
  type CelestialAssetId,
  type PlanetId,
} from '@/config/assets';
import { PLANETS, type PlanetData } from '@/data/planets';
import {
  HERO_MOONS,
  MINOR_MOON_COUNTS,
  MOON_MAP,
  MOONS_BY_PLANET,
  getMoonDisplayRadius,
  getTrueScalePlanetRadius,
  type MoonData,
} from '@/data/moons';
import type { OrbitalMode, SizeScaleMode } from '@/hooks/useSolarisState';
import {
  createAtmosphereMaterial,
  createEarthCloudTexture,
  createEarthNightLightsMaterial,
  createRadialGlowTexture,
  createSolarCoronaMaterial,
} from '@/3d/solarShaders';
import {
  createCraterBumpTexture,
  createEarthNightLightsTexture,
  createGasBandWispTexture,
  createMoonAlbedoTexture,
  createPlanetaryRingTexture,
  createVenusCloudTexture,
} from '@/3d/proceduralTextures';
import { disposeObject3D } from '@/lib/three-utils';

export type InspectTarget = 'overview' | PlanetId | 'sun' | 'spacecraft' | `moon:${string}`;

interface SolarisCanvasProps {
  selectedTarget: InspectTarget;
  orbitalMode: OrbitalMode;
  showOrbits: boolean;
  showMoons: boolean;
  sizeScale: SizeScaleMode;
  highQuality: boolean;
  introActive: boolean;
  resetSignal: number;
  onSelectTarget: (target: InspectTarget) => void;
  onLoadProgress: (progress: number, ready: boolean, status: string) => void;
}

interface MoonRuntime {
  data: MoonData;
  orbitPivot: THREE.Group;
  orbitLine: THREE.LineLoop;
  anchor: THREE.Group;
  meshGroup: THREE.Group;
  hitMesh: THREE.Mesh;
  angle: number;
  baseOrbitRadius: number;
  baseVisualRadius: number;
  currentRadius: number;
}

interface MinorMoonOrbiter {
  radius: number;
  angle: number;
  speed: number;
  inclination: number;
  nodeAngle: number;
  scaleX: number;
  scaleY: number;
  scaleZ: number;
  spin: number;
}

interface MinorMoonSwarm {
  parentPlanet: PlanetId;
  mesh: THREE.InstancedMesh;
  orbiters: MinorMoonOrbiter[];
  orbitScaleGroup: THREE.Group;
}

interface PlanetRuntime {
  data: PlanetData;
  orbitPivot: THREE.Group;
  orbitLine: THREE.LineLoop;
  anchor: THREE.Group;
  planetScaleGroup: THREE.Group;
  tiltGroup: THREE.Group;
  spinGroup: THREE.Group;
  ringsGroup?: THREE.Group;
  hitMesh: THREE.Mesh;
  atmosphereMat?: THREE.ShaderMaterial;
  nightLightsMat?: THREE.ShaderMaterial;
  cloudMesh?: THREE.Mesh;
  moonsRoot: THREE.Group;
  moonRuntimes: MoonRuntime[];
  minorSwarm?: MinorMoonSwarm;
  orbitAngle: number;
  simplifiedAngle: number;
  simplifiedRadius: number;
  realisticRadius: number;
  showcaseRadius: number;
  trueScaleRadius: number;
  currentScaleFactor: number;
  normalizedScale?: number;
}

function normalizeModelToRadius(root: THREE.Object3D, targetRadius: number): number {
  const box = new THREE.Box3().setFromObject(root);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  const maxHalf = Math.max(size.x, size.y, size.z) * 0.5;
  const scaleFactor = maxHalf > 0.0001 ? targetRadius / maxHalf : 1;

  root.position.set(-center.x * scaleFactor, -center.y * scaleFactor, -center.z * scaleFactor);
  root.scale.setScalar(scaleFactor);
  return scaleFactor;
}

function enhanceLoadedGLBMaterials(
  root: THREE.Object3D,
  assetId: CelestialAssetId,
  maxAnisotropy = 4
): void {
  root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    obj.castShadow = false;
    obj.receiveShadow = false;

    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    mats.forEach((mat) => {
      if (!mat) return;
      if (mat instanceof THREE.MeshStandardMaterial || mat instanceof THREE.MeshPhysicalMaterial) {
        if (mat.map) {
          mat.map.colorSpace = THREE.SRGBColorSpace;
          mat.map.anisotropy = Math.min(8, maxAnisotropy);
          mat.map.needsUpdate = true;
        }
        if (assetId === 'sun') {
          mat.emissive = new THREE.Color('#ffaa44');
          mat.emissiveMap = mat.map;
          mat.emissiveIntensity = 1.72;
          mat.roughness = 0.2;
          mat.metalness = 0;
        } else if (assetId === 'saturn_rings') {
          mat.transparent = true;
          mat.side = THREE.DoubleSide;
          mat.depthWrite = false;
          mat.alphaTest = 0.01;
          mat.roughness = 0.68;
          mat.emissive = new THREE.Color('#2c2418');
          mat.emissiveIntensity = 0.22;
        } else if (assetId === 'spacecraft') {
          if (mat.name.includes('Engine_Glow')) {
            mat.emissive = new THREE.Color('#2794ff');
            mat.emissiveIntensity = 3.2;
          } else {
            mat.metalness = 0.82;
            mat.roughness = 0.22;
          }
        } else if (assetId === 'mercury' || assetId === 'moon') {
          mat.roughness = 0.94;
          mat.metalness = 0.02;
          mat.bumpMap = createCraterBumpTexture('heavy');
          mat.bumpScale = 0.036;
        } else if (assetId === 'mars') {
          mat.roughness = 0.88;
          mat.metalness = 0.02;
          mat.bumpMap = createCraterBumpTexture('heavy');
          mat.bumpScale = 0.032;
        } else if (assetId === 'earth') {
          mat.roughness = 0.48;
          mat.metalness = 0.1;
        } else {
          mat.roughness = Math.max(mat.roughness ?? 0.65, 0.46);
          mat.metalness = Math.min(mat.metalness ?? 0.0, 0.08);
        }
        mat.needsUpdate = true;
      }
    });
  });
}

function createOrbitLoop(
  radius: number,
  colorHex: string,
  opacity = 0.24,
  eccentricity = 0
): THREE.LineLoop {
  const segments = eccentricity > 0.05 ? 200 : 144;
  const pts: THREE.Vector3[] = [];
  const semiMinor = radius * Math.sqrt(Math.max(0.15, 1 - eccentricity * eccentricity));
  const focusOffset = radius * eccentricity;
  for (let i = 0; i < segments; i++) {
    const a = (i / segments) * Math.PI * 2;
    pts.push(new THREE.Vector3(Math.cos(a) * radius - focusOffset, 0, Math.sin(a) * semiMinor));
  }
  const geo = new THREE.BufferGeometry().setFromPoints(pts);
  const mat = new THREE.LineBasicMaterial({
    color: new THREE.Color(colorHex),
    transparent: true,
    opacity,
    depthWrite: false,
  });
  return new THREE.LineLoop(geo, mat);
}

/**
 * Creates a subtly deformed irregular asteroid-like geometry for small captured moons.
 */
function createIrregularMoonGeometry(radius: number, seed: number): THREE.BufferGeometry {
  const geo = new THREE.IcosahedronGeometry(radius, 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const len = Math.hypot(x, y, z) || 1;
    const nx = x / len;
    const ny = y / len;
    const nz = z / len;
    const lump =
      0.86 +
      0.16 * Math.sin(nx * 3.1 + seed) * Math.cos(ny * 2.7 - seed * 0.7) +
      0.09 * Math.sin(nz * 5.2 + nx * 4.1 + seed * 1.9);
    // Elongate slightly like Phobos / Amalthea / Hyperion
    pos.setXYZ(i, x * lump * 1.18, y * lump * 0.86, z * lump * 0.96);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Deterministic seeded PRNG for repeatable belts & minor moon shells.
 */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Helper to apply radial UV mapping onto a Three.js RingGeometry so concentric
 * ring textures wrap cleanly around Uranus & Neptune.
 */
function applyRadialRingUVs(geo: THREE.RingGeometry, innerR: number, outerR: number): void {
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  const range = Math.max(0.0001, outerR - innerR);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const r = Math.hypot(x, y);
    const u = Math.max(0, Math.min(1, (r - innerR) / range));
    uv.setXY(i, u, 0.5);
  }
  uv.needsUpdate = true;
}

export default function SolarisCanvas({
  selectedTarget,
  orbitalMode,
  showOrbits,
  showMoons,
  sizeScale,
  highQuality,
  introActive,
  resetSignal,
  onSelectTarget,
  onLoadProgress,
}: SolarisCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [webglError, setWebglError] = useState<string | null>(null);
  const [contextLost, setContextLost] = useState(false);

  const selectedTargetRef = useRef<InspectTarget>(selectedTarget);
  const orbitalModeRef = useRef<OrbitalMode>(orbitalMode);
  const showOrbitsRef = useRef<boolean>(showOrbits);
  const showMoonsRef = useRef<boolean>(showMoons);
  const sizeScaleRef = useRef<SizeScaleMode>(sizeScale);
  const highQualityRef = useRef<boolean>(highQuality);
  const onSelectTargetRef = useRef(onSelectTarget);
  const onLoadProgressRef = useRef(onLoadProgress);

  selectedTargetRef.current = selectedTarget;
  orbitalModeRef.current = orbitalMode;
  showOrbitsRef.current = showOrbits;
  showMoonsRef.current = showMoons;
  sizeScaleRef.current = sizeScale;
  highQualityRef.current = highQuality;
  onSelectTargetRef.current = onSelectTarget;
  onLoadProgressRef.current = onLoadProgress;

  const sceneApiRef = useRef<{
    focusTarget: (target: InspectTarget, immediate?: boolean) => void;
    applyOrbitalMode: (mode: OrbitalMode) => void;
    applyShowOrbits: (show: boolean) => void;
    applyShowMoons: (show: boolean) => void;
    applySizeScale: (scale: SizeScaleMode) => void;
    applyQuality: (hq: boolean) => void;
  } | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch {
      setWebglError('WebGL is unavailable or disabled on this device.');
      onLoadProgressRef.current(100, true, 'WebGL fallback active');
      return;
    }

    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();
    let isContextLost = false;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    renderer.setSize(width, height);
    renderer.setPixelRatio(
      Math.min(window.devicePixelRatio || 1, highQualityRef.current ? 1.5 : 1.0)
    );
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.touchAction = 'none';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#02040b');
    scene.fog = new THREE.FogExp2('#02040b', 0.0012);

    const camera = new THREE.PerspectiveCamera(46, width / height, 0.15, 650);
    camera.position.set(0, 48, 92);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.048;
    controls.rotateSpeed = 0.68;
    controls.zoomSpeed = 0.78;
    controls.enablePan = false;
    controls.minDistance = 0.4;
    controls.maxDistance = 160;
    controls.maxPolarAngle = Math.PI * 0.92;
    controls.minPolarAngle = Math.PI * 0.06;
    controls.target.set(0, 0, 0);
    controls.touches = {
      ONE: THREE.TOUCH.ROTATE,
      TWO: THREE.TOUCH.DOLLY_PAN,
    };

    // Post-processing
    const composer = new EffectComposer(renderer);
    const renderPass = new RenderPass(scene, camera);
    const bloomPass = new UnrealBloomPass(
      new THREE.Vector2(width, height),
      0.48,
      0.56,
      0.76
    );
    const outputPass = new OutputPass();
    composer.addPass(renderPass);
    composer.addPass(bloomPass);
    composer.addPass(outputPass);

    // Lighting: strong directional solar key + restrained galactic fill for clear day/night weight
    const sunLight = new THREE.PointLight('#fff1d4', 5.8, 360, 0.24);
    sunLight.position.set(0, 0, 0);
    scene.add(sunLight);

    const ambientLight = new THREE.AmbientLight('#1c2a44', 0.24);
    scene.add(ambientLight);

    const hemiLight = new THREE.HemisphereLight('#4c6da8', '#060912', 0.22);
    scene.add(hemiLight);

    // 1. Multi-layered 3D Starfield + subtle Milky Way Galactic Band
    const starRng = mulberry32(42);
    const starCount = 3400;
    const starPos = new Float32Array(starCount * 3);
    const starCol = new Float32Array(starCount * 3);
    const starPalette = [
      new THREE.Color('#ffffff'),
      new THREE.Color('#cfe4ff'),
      new THREE.Color('#ffe8c2'),
      new THREE.Color('#a7c4ff'),
      new THREE.Color('#ffd3a6'),
    ];
    for (let i = 0; i < starCount; i++) {
      const inBand = i > 2000;
      const r = 140 + starRng() * 210;
      let theta: number;
      if (inBand) {
        // Concentrated along a tilted galactic band
        const spread = (starRng() - 0.5) * 0.42 + (starRng() - 0.5) * 0.24;
        theta = Math.PI * 0.5 + spread;
      } else {
        theta = Math.acos(2 * starRng() - 1);
      }
      const phi = starRng() * Math.PI * 2;
      let x = r * Math.sin(theta) * Math.cos(phi);
      let y = r * Math.cos(theta);
      let z = r * Math.sin(theta) * Math.sin(phi);
      if (inBand) {
        // Tilt galactic plane ~28 deg
        const tilt = 0.48;
        const ny = y * Math.cos(tilt) - z * Math.sin(tilt);
        const nz = y * Math.sin(tilt) + z * Math.cos(tilt);
        y = ny;
        z = nz;
      }
      starPos[i * 3] = x;
      starPos[i * 3 + 1] = y;
      starPos[i * 3 + 2] = z;
      const c = starPalette[i % starPalette.length];
      const bright = (inBand ? 0.35 : 0.52) + starRng() * 0.48;
      starCol[i * 3] = c.r * bright;
      starCol[i * 3 + 1] = c.g * bright;
      starCol[i * 3 + 2] = c.b * bright;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(starCol, 3));
    const starMat = new THREE.PointsMaterial({
      size: 0.65,
      vertexColors: true,
      transparent: true,
      opacity: 0.92,
      sizeAttenuation: true,
      depthWrite: false,
    });
    const stars = new THREE.Points(starGeo, starMat);
    scene.add(stars);

    // 2. Subtle deep-space nebula clouds
    const nebulaGroup = new THREE.Group();
    const nebulaSpecs = [
      { pos: [-120, 38, -145], color: 'rgba(77, 163, 255, 0.14)', scale: 155 },
      { pos: [128, -32, -128], color: 'rgba(155, 114, 255, 0.14)', scale: 175 },
      { pos: [20, 72, 148], color: 'rgba(42, 95, 168, 0.11)', scale: 155 },
      { pos: [-100, -48, 122], color: 'rgba(255, 178, 87, 0.07)', scale: 125 },
    ];
    nebulaSpecs.forEach((n) => {
      const tex = createRadialGlowTexture(n.color, 'rgba(12, 20, 46, 0.03)');
      const spriteMat = new THREE.SpriteMaterial({
        map: tex,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const sprite = new THREE.Sprite(spriteMat);
      sprite.position.set(n.pos[0], n.pos[1], n.pos[2]);
      sprite.scale.set(n.scale, n.scale, 1);
      nebulaGroup.add(sprite);
    });
    scene.add(nebulaGroup);

    // 3. The Sun (Blender GLB + animated corona + solar glow)
    const sunGroup = new THREE.Group();
    scene.add(sunGroup);

    const sunFallback = new THREE.Mesh(
      new THREE.SphereGeometry(CELESTIAL_ASSETS.sun.sceneRadius, 48, 32),
      new THREE.MeshBasicMaterial({ color: '#ffae42' })
    );
    sunGroup.add(sunFallback);

    const coronaMat = createSolarCoronaMaterial();
    const coronaMesh = new THREE.Mesh(
      new THREE.SphereGeometry(CELESTIAL_ASSETS.sun.sceneRadius * 1.07, 48, 32),
      coronaMat
    );
    sunGroup.add(coronaMesh);

    const sunHaloTex = createRadialGlowTexture(
      'rgba(255, 224, 140, 0.62)',
      'rgba(255, 130, 36, 0.2)'
    );
    const sunHalo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: sunHaloTex,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    sunHalo.scale.set(24, 24, 1);
    sunGroup.add(sunHalo);

    const sunHitMesh = new THREE.Mesh(
      new THREE.SphereGeometry(CELESTIAL_ASSETS.sun.sceneRadius * 1.2, 16, 12),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    sunHitMesh.userData = { target: 'sun' as InspectTarget };
    sunGroup.add(sunHitMesh);

    // 4. Asteroid Belt (Mars–Jupiter) & Kuiper Belt (beyond Neptune) via InstancedMesh
    const dummy = new THREE.Object3D();
    const beltGeo = new THREE.DodecahedronGeometry(0.11, 0);

    const asteroidRng = mulberry32(1337);
    const asteroidCount = 850;
    const asteroidMat = new THREE.MeshStandardMaterial({
      color: '#8f8478',
      roughness: 0.94,
      metalness: 0.08,
    });
    const asteroidBelt = new THREE.InstancedMesh(beltGeo, asteroidMat, asteroidCount);
    const asteroidColor = new THREE.Color();
    for (let i = 0; i < asteroidCount; i++) {
      const r = 21.1 + asteroidRng() * 3.1;
      const a = asteroidRng() * Math.PI * 2;
      const y = (asteroidRng() - 0.5) * 1.35;
      dummy.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
      dummy.rotation.set(asteroidRng() * Math.PI, asteroidRng() * Math.PI, asteroidRng() * Math.PI);
      const s = 0.28 + asteroidRng() * 0.92;
      dummy.scale.set(s * (0.7 + asteroidRng() * 0.6), s * (0.6 + asteroidRng() * 0.5), s);
      dummy.updateMatrix();
      asteroidBelt.setMatrixAt(i, dummy.matrix);
      const shade = 0.45 + asteroidRng() * 0.45;
      asteroidColor.setRGB(shade * 0.95, shade * 0.88, shade * 0.8);
      asteroidBelt.setColorAt(i, asteroidColor);
    }
    asteroidBelt.instanceMatrix.needsUpdate = true;
    if (asteroidBelt.instanceColor) asteroidBelt.instanceColor.needsUpdate = true;
    scene.add(asteroidBelt);

    const kuiperRng = mulberry32(9001);
    const kuiperCount = 620;
    const kuiperMat = new THREE.MeshStandardMaterial({
      color: '#9fb0c4',
      roughness: 0.88,
      metalness: 0.05,
    });
    const kuiperBelt = new THREE.InstancedMesh(beltGeo, kuiperMat, kuiperCount);
    for (let i = 0; i < kuiperCount; i++) {
      const r = 55.5 + kuiperRng() * 14.0;
      const a = kuiperRng() * Math.PI * 2;
      const y = (kuiperRng() - 0.5) * 3.8;
      dummy.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
      dummy.rotation.set(kuiperRng() * Math.PI, kuiperRng() * Math.PI, kuiperRng() * Math.PI);
      const s = 0.32 + kuiperRng() * 0.95;
      dummy.scale.set(s, s * 0.8, s * 1.1);
      dummy.updateMatrix();
      kuiperBelt.setMatrixAt(i, dummy.matrix);
      const icy = 0.45 + kuiperRng() * 0.45;
      asteroidColor.setRGB(icy * 0.82, icy * 0.9, icy);
      kuiperBelt.setColorAt(i, asteroidColor);
    }
    kuiperBelt.instanceMatrix.needsUpdate = true;
    if (kuiperBelt.instanceColor) kuiperBelt.instanceColor.needsUpdate = true;
    scene.add(kuiperBelt);

    // 5. Planets & ALL 288 Confirmed Moons
    const solarSystemRoot = new THREE.Group();
    scene.add(solarSystemRoot);

    const planetRuntimes: Record<PlanetId, PlanetRuntime> = {} as Record<PlanetId, PlanetRuntime>;
    const moonRuntimeMap = new Map<string, MoonRuntime>();
    const pickables: THREE.Object3D[] = [sunHitMesh];
    const initialAngles = [0.4, 1.85, 3.1, 4.4, 0.95, 2.55, 4.95, 5.75];

    const minorMoonGeo = new THREE.DodecahedronGeometry(1, 0);
    const enceladusPlumeTex = createRadialGlowTexture(
      'rgba(185, 228, 255, 0.7)',
      'rgba(95, 175, 255, 0.14)'
    );

    PLANETS.forEach((planet, idx) => {
      const asset = CELESTIAL_ASSETS[planet.id];
      const showcaseRadius = asset.sceneRadius;
      const trueScaleRadius = getTrueScalePlanetRadius(planet.id);
      const initScaleFactor =
        sizeScaleRef.current === 'true' ? trueScaleRadius / showcaseRadius : 1;

      const orbitPivot = new THREE.Group();
      const incRad = THREE.MathUtils.degToRad(planet.orbitalElements.inclinationDeg * 0.55);
      orbitPivot.rotation.z = incRad;
      solarSystemRoot.add(orbitPivot);

      const orbitLine = createOrbitLoop(planet.visualOrbitRadius, planet.accentHex, 0.24);
      orbitLine.visible = showOrbitsRef.current;
      orbitPivot.add(orbitLine);

      const anchor = new THREE.Group();
      const angle = initialAngles[idx] ?? idx * 0.8;
      anchor.position.set(
        Math.cos(angle) * planet.visualOrbitRadius,
        0,
        Math.sin(angle) * planet.visualOrbitRadius
      );
      orbitPivot.add(anchor);

      const planetScaleGroup = new THREE.Group();
      planetScaleGroup.scale.setScalar(initScaleFactor);
      anchor.add(planetScaleGroup);

      const tiltGroup = new THREE.Group();
      tiltGroup.rotation.z = THREE.MathUtils.degToRad(
        planet.axialTiltDeg > 90 ? 180 - planet.axialTiltDeg : planet.axialTiltDeg
      );
      planetScaleGroup.add(tiltGroup);

      const spinGroup = new THREE.Group();
      tiltGroup.add(spinGroup);

      let ringsGroup: THREE.Group | undefined;
      if (planet.id === 'saturn') {
        ringsGroup = new THREE.Group();
        tiltGroup.add(ringsGroup);
      }

      const fallbackMesh = new THREE.Mesh(
        new THREE.SphereGeometry(showcaseRadius, 40, 28),
        new THREE.MeshStandardMaterial({
          color: asset.fallbackColor,
          roughness: planet.classification === 'Terrestrial' ? 0.82 : 0.65,
          metalness: 0.04,
        })
      );
      spinGroup.add(fallbackMesh);

      // Atmospheric Fresnel rim with warm terminator scattering
      let atmosphereMat: THREE.ShaderMaterial | undefined;
      if (asset.atmosphereColor) {
        const atmoIntensity =
          planet.id === 'earth'
            ? 0.82
            : planet.id === 'venus'
              ? 0.72
              : planet.id === 'mars'
                ? 0.44
                : 0.56;
        const terminatorHex =
          planet.id === 'earth'
            ? '#ff935e'
            : planet.id === 'venus'
              ? '#ffd080'
              : planet.id === 'mars'
                ? '#ff7a4f'
                : undefined;
        atmosphereMat = createAtmosphereMaterial(
          asset.atmosphereColor,
          atmoIntensity,
          planet.id === 'earth' ? 3.2 : 3.5,
          terminatorHex
        );
        const atmoMesh = new THREE.Mesh(
          new THREE.SphereGeometry(showcaseRadius * 1.055, 40, 28),
          atmosphereMat
        );
        atmoMesh.renderOrder = 3;
        tiltGroup.add(atmoMesh);
      }

      // Earth: animated clouds + night-side city lights
      let cloudMesh: THREE.Mesh | undefined;
      let nightLightsMat: THREE.ShaderMaterial | undefined;
      if (planet.id === 'earth') {
        const nightTex = createEarthNightLightsTexture(512, 256);
        nightLightsMat = createEarthNightLightsMaterial(nightTex);
        const nightMesh = new THREE.Mesh(
          new THREE.SphereGeometry(showcaseRadius * 1.012, 40, 28),
          nightLightsMat
        );
        nightMesh.renderOrder = 1;
        spinGroup.add(nightMesh);

        const cloudTex = createEarthCloudTexture(512, 256);
        cloudMesh = new THREE.Mesh(
          new THREE.SphereGeometry(showcaseRadius * 1.028, 40, 28),
          new THREE.MeshStandardMaterial({
            map: cloudTex,
            transparent: true,
            opacity: 0.6,
            depthWrite: false,
            roughness: 0.88,
          })
        );
        cloudMesh.renderOrder = 2;
        tiltGroup.add(cloudMesh);
      } else if (planet.id === 'venus') {
        // Super-rotating golden sulfuric clouds
        cloudMesh = new THREE.Mesh(
          new THREE.SphereGeometry(showcaseRadius * 1.018, 36, 24),
          new THREE.MeshStandardMaterial({
            map: createVenusCloudTexture(512, 256),
            transparent: true,
            opacity: 0.52,
            depthWrite: false,
            roughness: 0.82,
          })
        );
        tiltGroup.add(cloudMesh);
      } else if (planet.id === 'jupiter') {
        cloudMesh = new THREE.Mesh(
          new THREE.SphereGeometry(showcaseRadius * 1.012, 36, 24),
          new THREE.MeshStandardMaterial({
            map: createGasBandWispTexture('jupiter', '#f5dec2', '#c88c5c', 0.28),
            transparent: true,
            opacity: 0.42,
            depthWrite: false,
            roughness: 0.72,
          })
        );
        tiltGroup.add(cloudMesh);
      } else if (planet.id === 'saturn') {
        cloudMesh = new THREE.Mesh(
          new THREE.SphereGeometry(showcaseRadius * 1.012, 36, 24),
          new THREE.MeshStandardMaterial({
            map: createGasBandWispTexture('saturn', '#fff0c8', '#d6b67c', 0.22),
            transparent: true,
            opacity: 0.36,
            depthWrite: false,
            roughness: 0.74,
          })
        );
        tiltGroup.add(cloudMesh);
      } else if (planet.id === 'neptune' || planet.id === 'uranus') {
        cloudMesh = new THREE.Mesh(
          new THREE.SphereGeometry(showcaseRadius * 1.014, 36, 24),
          new THREE.MeshStandardMaterial({
            map: createGasBandWispTexture(
              planet.id,
              planet.id === 'neptune' ? '#d4e8ff' : '#d8f7ff',
              planet.id === 'neptune' ? '#497eff' : '#85dce8',
              planet.id === 'neptune' ? 0.3 : 0.18
            ),
            transparent: true,
            opacity: planet.id === 'neptune' ? 0.42 : 0.28,
            depthWrite: false,
            roughness: 0.68,
          })
        );
        tiltGroup.add(cloudMesh);
      }

      // Upgraded radial-textured narrow ring systems for Uranus & Neptune
      if (planet.id === 'uranus' || planet.id === 'neptune') {
        const innerR = planet.id === 'uranus' ? showcaseRadius * 1.44 : showcaseRadius * 1.42;
        const outerR = planet.id === 'uranus' ? showcaseRadius * 1.98 : showcaseRadius * 1.78;
        const ringGeo = new THREE.RingGeometry(innerR, outerR, 96);
        applyRadialRingUVs(ringGeo, innerR, outerR);
        const ringMat = new THREE.MeshBasicMaterial({
          map: createPlanetaryRingTexture(planet.id),
          transparent: true,
          opacity: planet.id === 'uranus' ? 0.58 : 0.34,
          side: THREE.DoubleSide,
          depthWrite: false,
        });
        const ringMesh = new THREE.Mesh(ringGeo, ringMat);
        ringMesh.rotation.x = Math.PI / 2;
        ringMesh.renderOrder = 4;
        tiltGroup.add(ringMesh);
      }

      // Moons root attached to planet anchor
      const moonsRoot = new THREE.Group();
      moonsRoot.visible = showMoonsRef.current;
      anchor.add(moonsRoot);

      const moonRuntimes: MoonRuntime[] = [];
      const hostMoons = MOONS_BY_PLANET[planet.id];

      hostMoons.forEach((moon) => {
        const mPivot = new THREE.Group();
        // Inclination tilted relative to host equator (clamp extremes softly for readability)
        const effInc =
          moon.inclinationDeg > 90 ? 180 - moon.inclinationDeg : moon.inclinationDeg;
        mPivot.rotation.z = THREE.MathUtils.degToRad(Math.min(effInc, 28));
        mPivot.rotation.y = (moon.rank * 1.3) % (Math.PI * 2);
        moonsRoot.add(mPivot);

        const orbitScale = sizeScaleRef.current === 'true' ? Math.max(initScaleFactor * 0.72, 0.34) : 1;
        const mOrbitLine = createOrbitLoop(
          moon.visualOrbitRadius * orbitScale,
          moon.colorHex,
          moon.rank <= 4 ? 0.22 : 0.12,
          moon.eccentricity
        );
        mOrbitLine.visible = showOrbitsRef.current;
        mPivot.add(mOrbitLine);

        const mAnchor = new THREE.Group();
        mPivot.add(mAnchor);

        const mMeshGroup = new THREE.Group();
        mAnchor.add(mMeshGroup);

        const baseVisualRadius = getMoonDisplayRadius(moon, showcaseRadius, 'showcase');
        const activeHostR = sizeScaleRef.current === 'true' ? trueScaleRadius : showcaseRadius;
        const initialMoonR = getMoonDisplayRadius(moon, activeHostR, sizeScaleRef.current);

        // Unique procedural geometry & PBR material for every hero moon
        const mGeo = moon.irregular
          ? createIrregularMoonGeometry(baseVisualRadius, moon.rank * 2.1 + idx)
          : new THREE.SphereGeometry(baseVisualRadius, 28, 20);

        const bumpVariant =
          moon.texturePreset === 'io'
            ? 'volcanic'
            : moon.texturePreset === 'europa' ||
                moon.texturePreset === 'enceladus' ||
                moon.texturePreset === 'triton'
              ? 'icy'
              : 'heavy';

        const mMat = new THREE.MeshStandardMaterial({
          map: createMoonAlbedoTexture(moon.texturePreset),
          bumpMap: createCraterBumpTexture(bumpVariant),
          bumpScale: moon.irregular ? 0.032 : 0.018,
          roughness:
            moon.texturePreset === 'enceladus' || moon.texturePreset === 'europa'
              ? 0.42
              : moon.texturePreset === 'titan'
                ? 0.76
                : 0.88,
          metalness: 0.03,
        });

        const mMesh = new THREE.Mesh(mGeo, mMat);
        mMeshGroup.add(mMesh);

        // Titan haze / Triton nitrogen thin atmosphere / Enceladus icy halo
        if (moon.atmosphereColor) {
          const mAtmo = new THREE.Mesh(
            new THREE.SphereGeometry(baseVisualRadius * 1.12, 24, 16),
            createAtmosphereMaterial(
              moon.atmosphereColor,
              moon.id === 'titan' ? 0.85 : 0.46,
              2.6,
              moon.id === 'titan' ? '#ffd07a' : '#bfe2ff'
            )
          );
          mMeshGroup.add(mAtmo);
        }

        // Enceladus south-polar cryovolcanic geyser plume glow
        if (moon.hasPlume) {
          const plume = new THREE.Sprite(
            new THREE.SpriteMaterial({
              map: enceladusPlumeTex,
              transparent: true,
              blending: THREE.AdditiveBlending,
              depthWrite: false,
            })
          );
          plume.position.set(0, -baseVisualRadius * 1.38, 0);
          plume.scale.set(baseVisualRadius * 1.9, baseVisualRadius * 2.4, 1);
          mMeshGroup.add(plume);
        }

        // Apply initial size scale relative to baseVisualRadius
        mMeshGroup.scale.setScalar(initialMoonR / baseVisualRadius);

        // Generous clickable hit-sphere for each named moon
        const mHitMesh = new THREE.Mesh(
          new THREE.SphereGeometry(Math.max(baseVisualRadius * 2.6, 0.22), 10, 8),
          new THREE.MeshBasicMaterial({ visible: false })
        );
        mHitMesh.userData = { target: `moon:${moon.id}` as InspectTarget };
        mAnchor.add(mHitMesh);
        pickables.push(mHitMesh);

        const mRt: MoonRuntime = {
          data: moon,
          orbitPivot: mPivot,
          orbitLine: mOrbitLine,
          anchor: mAnchor,
          meshGroup: mMeshGroup,
          hitMesh: mHitMesh,
          angle: moon.initialAngle,
          baseOrbitRadius: moon.visualOrbitRadius,
          baseVisualRadius,
          currentRadius: initialMoonR,
        };
        moonRuntimes.push(mRt);
        moonRuntimeMap.set(moon.id, mRt);
      });

      // Minor & Irregular Confirmed Moons InstancedMesh Swarm (brings total to EXACT 288 moons!)
      let minorSwarm: MinorMoonSwarm | undefined;
      const minorCount = MINOR_MOON_COUNTS[planet.id];
      if (minorCount > 0) {
        const mRng = mulberry32(idx * 1009 + 77);
        const orbitScaleGroup = new THREE.Group();
        moonsRoot.add(orbitScaleGroup);

        const swarmMat = new THREE.MeshStandardMaterial({
          color: '#a8aeb8',
          roughness: 0.92,
          metalness: 0.05,
        });
        const swarmMesh = new THREE.InstancedMesh(minorMoonGeo, swarmMat, minorCount);
        const orbiters: MinorMoonOrbiter[] = [];
        const tmpColor = new THREE.Color();

        const minR =
          planet.id === 'jupiter'
            ? 3.1
            : planet.id === 'saturn'
              ? 3.9
              : planet.id === 'uranus'
                ? 2.2
                : 2.1;
        const maxR =
          planet.id === 'jupiter'
            ? 9.6
            : planet.id === 'saturn'
              ? 11.4
              : planet.id === 'uranus'
                ? 6.6
                : 6.2;

        for (let i = 0; i < minorCount; i++) {
          const isOuter = i > minorCount * 0.25;
          const r = minR + Math.pow(mRng(), isOuter ? 0.72 : 1.35) * (maxR - minR);
          const retrograde = isOuter && mRng() > 0.32;
          const size = 0.016 + mRng() * 0.028;
          orbiters.push({
            radius: r,
            angle: mRng() * Math.PI * 2,
            speed: (retrograde ? -1 : 1) * (0.06 + (1 / r) * 0.65) * (0.65 + mRng() * 0.7),
            inclination: (mRng() - 0.5) * (isOuter ? 0.62 : 0.08),
            nodeAngle: mRng() * Math.PI * 2,
            scaleX: size * (0.75 + mRng() * 0.7),
            scaleY: size * (0.6 + mRng() * 0.55),
            scaleZ: size * (0.75 + mRng() * 0.65),
            spin: (mRng() - 0.5) * 1.4,
          });
          const tone = 0.42 + mRng() * 0.48;
          tmpColor.setRGB(tone * 0.96, tone * 0.94, tone);
          swarmMesh.setColorAt(i, tmpColor);
        }
        if (swarmMesh.instanceColor) swarmMesh.instanceColor.needsUpdate = true;
        orbitScaleGroup.add(swarmMesh);
        minorSwarm = {
          parentPlanet: planet.id,
          mesh: swarmMesh,
          orbiters,
          orbitScaleGroup,
        };
      }

      // Invisible generous touch hit-sphere for planet
      const hitMesh = new THREE.Mesh(
        new THREE.SphereGeometry(Math.max(showcaseRadius * 1.45, 1.25), 14, 12),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hitMesh.userData = { target: planet.id as InspectTarget };
      anchor.add(hitMesh);
      pickables.push(hitMesh);

      planetRuntimes[planet.id] = {
        data: planet,
        orbitPivot,
        orbitLine,
        anchor,
        planetScaleGroup,
        tiltGroup,
        spinGroup,
        ringsGroup,
        hitMesh,
        atmosphereMat,
        nightLightsMat,
        cloudMesh,
        moonsRoot,
        moonRuntimes,
        minorSwarm,
        orbitAngle: angle,
        simplifiedAngle: (idx / PLANETS.length) * Math.PI * 1.65 - 0.8,
        simplifiedRadius: 8.5 + idx * 5.2,
        realisticRadius: planet.visualOrbitRadius,
        showcaseRadius,
        trueScaleRadius,
        currentScaleFactor: initScaleFactor,
      };
    });

    // 6. Spacecraft & Ion Trail
    const spacecraftRoot = new THREE.Group();
    scene.add(spacecraftRoot);

    const spacecraftModelGroup = new THREE.Group();
    spacecraftRoot.add(spacecraftModelGroup);

    const scFallback = new THREE.Mesh(
      new THREE.ConeGeometry(0.32, 1.1, 12),
      new THREE.MeshStandardMaterial({ color: '#9ab0cc', metalness: 0.8, roughness: 0.25 })
    );
    scFallback.rotation.x = Math.PI / 2;
    spacecraftModelGroup.add(scFallback);

    const scGlowTex = createRadialGlowTexture('rgba(64, 172, 255, 0.72)', 'rgba(20, 90, 220, 0.12)');
    const scThrusterGlow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: scGlowTex,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    scThrusterGlow.position.set(0, 0, -0.75);
    scThrusterGlow.scale.set(1.6, 1.6, 1);
    spacecraftModelGroup.add(scThrusterGlow);

    const scHitMesh = new THREE.Mesh(
      new THREE.SphereGeometry(1.5, 12, 10),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    scHitMesh.userData = { target: 'spacecraft' as InspectTarget };
    spacecraftRoot.add(scHitMesh);
    pickables.push(scHitMesh);

    const trailCount = 52;
    const trailPositions = new Float32Array(trailCount * 3);
    const trailGeo = new THREE.BufferGeometry();
    trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPositions, 3));
    const trailMat = new THREE.PointsMaterial({
      color: '#4da3ff',
      size: 0.22,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const trailPoints = new THREE.Points(trailGeo, trailMat);
    scene.add(trailPoints);

    // 7. Load all 12 Blender GLB models progressively
    let disposed = false;
    const loader = new GLTFLoader();
    const assetOrder: CelestialAssetId[] = [
      'sun',
      'earth',
      'mars',
      'mercury',
      'venus',
      'moon',
      'jupiter',
      'saturn',
      'saturn_rings',
      'uranus',
      'neptune',
      'spacecraft',
    ];
    let loadedCount = 0;
    const totalAssets = assetOrder.length;
    onLoadProgressRef.current(8, false, 'Initializing deep space telemetry...');

    const loadSingleAsset = (id: CelestialAssetId): Promise<void> => {
      const entry = CELESTIAL_ASSETS[id];
      return new Promise((resolve) => {
        loader.load(
          entry.glbPath,
          (gltf) => {
            if (disposed) {
              disposeObject3D(gltf.scene);
              resolve();
              return;
            }
            const model = gltf.scene;
            enhanceLoadedGLBMaterials(model, id, maxAnisotropy);

            if (id === 'sun') {
              sunGroup.remove(sunFallback);
              disposeObject3D(sunFallback);
              normalizeModelToRadius(model, entry.sceneRadius);
              sunGroup.add(model);
            } else if (id === 'moon') {
              const lunaRt = moonRuntimeMap.get('luna');
              if (lunaRt) {
                while (lunaRt.meshGroup.children.length > 0) {
                  const ch = lunaRt.meshGroup.children[0];
                  lunaRt.meshGroup.remove(ch);
                  disposeObject3D(ch);
                }
                normalizeModelToRadius(model, lunaRt.baseVisualRadius);
                lunaRt.meshGroup.add(model);
              }
            } else if (id === 'saturn_rings') {
              const saturnRt = planetRuntimes.saturn;
              const targetParent = saturnRt?.ringsGroup ?? saturnRt?.tiltGroup;
              if (targetParent) {
                while (targetParent.children.length > 0) {
                  const ch = targetParent.children[0];
                  targetParent.remove(ch);
                  disposeObject3D(ch);
                }
                const saturnOriginalRadius = 3.5;
                const saturnRatio = CELESTIAL_ASSETS.saturn.sceneRadius / saturnOriginalRadius;
                model.updateMatrixWorld(true);
                const box = new THREE.Box3().setFromObject(model);
                const center = new THREE.Vector3();
                box.getCenter(center);
                model.position.set(
                  -center.x * saturnRatio,
                  -center.y * saturnRatio,
                  -center.z * saturnRatio
                );
                model.scale.setScalar(saturnRatio);
                targetParent.add(model);
              }
            } else if (id === 'spacecraft') {
              while (spacecraftModelGroup.children.length > 0) {
                const ch = spacecraftModelGroup.children[0];
                if (ch === scThrusterGlow) {
                  spacecraftModelGroup.remove(ch);
                } else {
                  spacecraftModelGroup.remove(ch);
                  disposeObject3D(ch);
                }
              }
              normalizeModelToRadius(model, entry.sceneRadius);
              spacecraftModelGroup.add(model);
              spacecraftModelGroup.add(scThrusterGlow);
            } else {
              const rt = planetRuntimes[id as PlanetId];
              if (rt) {
                const preservedNight = rt.spinGroup.children.find(
                  (c) => c instanceof THREE.Mesh && c.material === rt.nightLightsMat
                );
                while (rt.spinGroup.children.length > 0) {
                  const ch = rt.spinGroup.children[0];
                  rt.spinGroup.remove(ch);
                  if (ch !== preservedNight) {
                    disposeObject3D(ch);
                  }
                }
                rt.normalizedScale = normalizeModelToRadius(model, entry.sceneRadius);
                rt.spinGroup.add(model);
                if (preservedNight) {
                  rt.spinGroup.add(preservedNight);
                }
              }
            }

            loadedCount += 1;
            const pct = Math.round((loadedCount / totalAssets) * 100);
            const ready = loadedCount >= 5;
            onLoadProgressRef.current(
              pct,
              ready,
              loadedCount === totalAssets
                ? 'All 8 planets & 288 moons synced'
                : `Syncing ${entry.label} 3D mesh (${loadedCount}/${totalAssets})...`
            );
            resolve();
          },
          undefined,
          () => {
            loadedCount += 1;
            const pct = Math.round((loadedCount / totalAssets) * 100);
            onLoadProgressRef.current(pct, loadedCount >= 5, `Using fallback for ${entry.label}`);
            resolve();
          }
        );
      });
    };

    void (async () => {
      await Promise.all(assetOrder.slice(0, 6).map(loadSingleAsset));
      if (!disposed) {
        await Promise.all(assetOrder.slice(6).map(loadSingleAsset));
      }
    })();

    // 8. Camera Focus, Orbital Mode & True Relative Scale Transitions
    const lastFocusWorldPos = new THREE.Vector3();
    let activeTrackObj: THREE.Object3D | null = null;
    let cameraTransitioning = false;
    let activeTimeline: gsap.core.Timeline | null = null;
    let introTween: gsap.core.Tween | null = null;

    const applyPanelViewOffset = (target: InspectTarget) => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      if (w < 1 || h < 1) return;
      if (target === 'overview') {
        camera.clearViewOffset();
      } else if (w >= 768) {
        const ratio = w < 1150 ? 0.105 : 0.14;
        const shiftX = Math.round(Math.min(w * ratio, 195));
        camera.setViewOffset(w, h, shiftX, 0, w, h);
      } else {
        const shiftY = Math.round(Math.min(h * 0.17, 145));
        camera.setViewOffset(w, h, 0, shiftY, w, h);
      }
      camera.updateProjectionMatrix();
    };

    const getTargetWorldAndDistance = (
      target: InspectTarget
    ): { obj: THREE.Object3D | null; dist: number; minD: number; maxD: number } => {
      if (target === 'overview') {
        const isTopDown = orbitalModeRef.current === 'top-down';
        return {
          obj: null,
          dist: isTopDown ? 72 : 58,
          minD: 12,
          maxD: 155,
        };
      }
      if (target === 'sun') {
        return {
          obj: sunGroup,
          dist: CELESTIAL_ASSETS.sun.sceneRadius * 3.2,
          minD: CELESTIAL_ASSETS.sun.sceneRadius * 1.95,
          maxD: 45,
        };
      }
      if (target === 'spacecraft') {
        return {
          obj: spacecraftRoot,
          dist: 4.0,
          minD: 2.0,
          maxD: 16,
        };
      }
      if (target.startsWith('moon:')) {
        const moonId = target.slice(5);
        const mRt = moonRuntimeMap.get(moonId);
        const mData = MOON_MAP[moonId];
        if (mRt && mData) {
          const r = Math.max(mRt.currentRadius, 0.015);
          return {
            obj: mRt.anchor,
            dist: Math.max(r * 4.8, 0.35),
            minD: Math.max(r * 2.1, 0.14),
            maxD: Math.max(r * 28, 6.0),
          };
        }
      }
      const rt = planetRuntimes[target as PlanetId];
      if (!rt) {
        return { obj: null, dist: 56, minD: 12, maxD: 145 };
      }
      const activeRadius =
        sizeScaleRef.current === 'true' ? rt.trueScaleRadius : rt.showcaseRadius;
      const mult = target === 'saturn' ? 4.8 : target === 'earth' ? 4.2 : 3.8;
      const minD =
        target === 'saturn'
          ? Math.max(activeRadius * 2.5, 0.7)
          : Math.max(activeRadius * 2.15, 0.35);
      return {
        obj: rt.anchor,
        dist: Math.max(activeRadius * mult, 0.85),
        minD,
        maxD: Math.max(activeRadius * 22, 18),
      };
    };

    const cancelAllCameraTweens = () => {
      if (introTween) {
        introTween.kill();
        introTween = null;
      }
      if (activeTimeline) {
        activeTimeline.kill();
        activeTimeline = null;
      }
      gsap.killTweensOf(camera.position);
      gsap.killTweensOf(controls.target);
      cameraTransitioning = false;
      controls.enabled = true;
    };

    const focusTarget = (target: InspectTarget, immediate = false) => {
      const info = getTargetWorldAndDistance(target);
      activeTrackObj = info.obj;
      controls.minDistance = info.minD;
      controls.maxDistance = info.maxD;
      applyPanelViewOffset(target);

      const destTarget = new THREE.Vector3(0, 0, 0);
      if (info.obj) {
        info.obj.getWorldPosition(destTarget);
      }
      lastFocusWorldPos.copy(destTarget);

      let destCam: THREE.Vector3;
      if (target === 'overview') {
        if (orbitalModeRef.current === 'top-down') {
          destCam = new THREE.Vector3(0, 88, 6);
        } else if (orbitalModeRef.current === 'simplified') {
          destCam = new THREE.Vector3(0, 34, 64);
        } else {
          destCam = new THREE.Vector3(14, 25, 54);
        }
      } else {
        const fromSun =
          destTarget.lengthSq() > 0.01 ? destTarget.clone().normalize() : new THREE.Vector3(0, 0, 1);
        const side = new THREE.Vector3(-fromSun.z, 0, fromSun.x).normalize();
        const offset = fromSun
          .clone()
          .multiplyScalar(-info.dist * 0.56)
          .add(side.multiplyScalar(info.dist * 0.78))
          .add(new THREE.Vector3(0, info.dist * 0.34, 0));
        destCam = destTarget.clone().add(offset);
      }

      cancelAllCameraTweens();

      if (immediate) {
        camera.position.copy(destCam);
        controls.target.copy(destTarget);
        controls.update();
        return;
      }

      cameraTransitioning = true;
      controls.enabled = false;
      const liveVec = new THREE.Vector3();
      const deltaVec = new THREE.Vector3();

      const tl = gsap.timeline({
        onUpdate: () => {
          if (activeTrackObj) {
            activeTrackObj.getWorldPosition(liveVec);
            deltaVec.copy(liveVec).sub(lastFocusWorldPos);
            controls.target.add(deltaVec);
            camera.position.add(deltaVec);
            lastFocusWorldPos.copy(liveVec);
          }
          camera.lookAt(controls.target);
        },
        onComplete: () => {
          cameraTransitioning = false;
          activeTimeline = null;
          controls.enabled = true;
          controls.update();
        },
      });
      activeTimeline = tl;

      tl.to(
        controls.target,
        {
          x: destTarget.x,
          y: destTarget.y,
          z: destTarget.z,
          duration: 1.12,
          ease: 'power3.inOut',
        },
        0
      );
      tl.to(
        camera.position,
        {
          x: destCam.x,
          y: destCam.y,
          z: destCam.z,
          duration: 1.22,
          ease: 'power3.inOut',
        },
        0
      );
    };

    const applyOrbitalMode = (mode: OrbitalMode) => {
      Object.values(planetRuntimes).forEach((rt) => {
        const targetTiltZ =
          mode === 'realistic'
            ? THREE.MathUtils.degToRad(rt.data.orbitalElements.inclinationDeg * 0.55)
            : 0;
        gsap.to(rt.orbitPivot.rotation, {
          z: targetTiltZ,
          duration: 0.9,
          ease: 'power2.out',
        });
      });
      if (selectedTargetRef.current === 'overview') {
        focusTarget('overview', false);
      }
    };

    const applyShowOrbits = (show: boolean) => {
      Object.values(planetRuntimes).forEach((rt) => {
        rt.orbitLine.visible = show;
        rt.moonRuntimes.forEach((mRt) => {
          mRt.orbitLine.visible = show;
        });
      });
    };

    const applyShowMoons = (show: boolean) => {
      Object.values(planetRuntimes).forEach((rt) => {
        rt.moonsRoot.visible = show;
      });
      if (!show && selectedTargetRef.current.startsWith('moon:')) {
        const mData = MOON_MAP[selectedTargetRef.current.slice(5)];
        if (mData) onSelectTargetRef.current(mData.parentPlanet);
      }
    };

    const applySizeScale = (scale: SizeScaleMode) => {
      Object.values(planetRuntimes).forEach((rt) => {
        const targetHostR = scale === 'true' ? rt.trueScaleRadius : rt.showcaseRadius;
        const factor = targetHostR / rt.showcaseRadius;
        rt.currentScaleFactor = factor;
        gsap.to(rt.planetScaleGroup.scale, {
          x: factor,
          y: factor,
          z: factor,
          duration: 1.0,
          ease: 'power2.inOut',
        });

        // Adjust moon radii & orbit ring scales proportionally
        const orbitScale = scale === 'true' ? Math.max(factor * 0.72, 0.34) : 1;
        rt.moonRuntimes.forEach((mRt) => {
          const newMoonR = getMoonDisplayRadius(mRt.data, targetHostR, scale);
          mRt.currentRadius = newMoonR;
          const mFactor = newMoonR / mRt.baseVisualRadius;
          gsap.to(mRt.meshGroup.scale, {
            x: mFactor,
            y: mFactor,
            z: mFactor,
            duration: 1.0,
            ease: 'power2.inOut',
          });
          gsap.to(mRt.orbitLine.scale, {
            x: orbitScale,
            y: 1,
            z: orbitScale,
            duration: 1.0,
            ease: 'power2.inOut',
          });
        });

        if (rt.minorSwarm) {
          gsap.to(rt.minorSwarm.orbitScaleGroup.scale, {
            x: orbitScale,
            y: orbitScale,
            z: orbitScale,
            duration: 1.0,
            ease: 'power2.inOut',
          });
        }
      });

      if (selectedTargetRef.current !== 'overview') {
        focusTarget(selectedTargetRef.current, false);
      }
    };

    const applyQuality = (hq: boolean) => {
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, hq ? 1.5 : 1.0));
      bloomPass.enabled = hq;
      starGeo.setDrawRange(0, hq ? starCount : Math.floor(starCount * 0.45));
      asteroidBelt.count = hq ? asteroidCount : Math.floor(asteroidCount * 0.4);
      kuiperBelt.visible = hq;
      Object.values(planetRuntimes).forEach((rt) => {
        if (rt.minorSwarm) {
          rt.minorSwarm.mesh.count = hq
            ? rt.minorSwarm.orbiters.length
            : Math.max(4, Math.floor(rt.minorSwarm.orbiters.length * 0.4));
        }
      });
    };
    applyQuality(highQualityRef.current);

    sceneApiRef.current = {
      focusTarget,
      applyOrbitalMode,
      applyShowOrbits,
      applyShowMoons,
      applySizeScale,
      applyQuality,
    };

    // Initial cinematic intro sweep
    if (introActive) {
      camera.position.set(-22, 48, 98);
      introTween = gsap.to(camera.position, {
        x: 14,
        y: 25,
        z: 54,
        duration: 2.3,
        ease: 'power2.out',
        onComplete: () => {
          introTween = null;
        },
      });
    } else {
      focusTarget(selectedTargetRef.current, true);
    }

    const handleUserInteract = () => {
      if (introTween || cameraTransitioning) {
        cancelAllCameraTweens();
      }
    };
    controls.addEventListener('start', handleUserInteract);
    renderer.domElement.addEventListener('wheel', handleUserInteract, { passive: true });

    // 9. Tap / Click Raycasting (planets, Sun, spacecraft, AND all 32 hero moons)
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let downX = 0;
    let downY = 0;

    const handlePointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };

    const handlePointerUp = (e: PointerEvent) => {
      const distMoved = Math.hypot(e.clientX - downX, e.clientY - downY);
      if (distMoved > 9) return;

      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(pickables, false);
      if (hits.length > 0) {
        // Prioritize moon hit when user is already inspecting its parent planet
        const current = selectedTargetRef.current;
        const preferred = hits.find((h) => {
          const t = h.object.userData.target as InspectTarget | undefined;
          return t && t.startsWith('moon:') && t !== current;
        });
        const hitTarget = (preferred ?? hits[0]).object.userData.target as InspectTarget | undefined;
        if (hitTarget) {
          onSelectTargetRef.current(hitTarget);
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', handlePointerDown);
    renderer.domElement.addEventListener('pointerup', handlePointerUp);

    // WebGL context loss / restore recovery for Chrome stability
    const handleContextLost = (e: Event) => {
      e.preventDefault();
      isContextLost = true;
      setContextLost(true);
      cancelAllCameraTweens();
    };

    const handleContextRestored = () => {
      isContextLost = false;
      setContextLost(false);
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      if (w >= 1 && h >= 1) {
        camera.aspect = w / h;
        applyPanelViewOffset(selectedTargetRef.current);
        renderer.setSize(w, h);
        composer.setSize(w, h);
        bloomPass.resolution.set(w, h);
      }
      if (!disposed) {
        animate();
      }
    };

    renderer.domElement.addEventListener('webglcontextlost', handleContextLost, false);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored, false);

    // 10. Resize handling
    const handleResize = () => {
      if (!container || isContextLost) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      if (w < 1 || h < 1) return;
      camera.aspect = w / h;
      applyPanelViewOffset(selectedTargetRef.current);
      renderer.setSize(w, h);
      composer.setSize(w, h);
      bloomPass.resolution.set(w, h);
    };
    window.addEventListener('resize', handleResize);

    // 11. Animation Loop
    const clock = new THREE.Clock();
    let rafId = 0;
    const scPrevPos = new THREE.Vector3(-12, 3, -16);
    const scNextPos = new THREE.Vector3();
    const scLookTarget = new THREE.Vector3();
    const scDir = new THREE.Vector3();
    const orbitTargetVec = new THREE.Vector3();
    const liveTrackPos = new THREE.Vector3();
    const deltaTrack = new THREE.Vector3();
    const minorDummy = new THREE.Object3D();
    let trailIndex = 0;
    let trailAccum = 0;

    let isTabHidden = typeof document !== 'undefined' && document.hidden;
    const handleVisibilityChange = () => {
      isTabHidden = document.hidden;
      if (!isTabHidden && !disposed && !isContextLost) {
        clock.getDelta(); // Reset dt to prevent simulation jump on tab return
        animate();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    const animate = () => {
      if (disposed || isContextLost || isTabHidden) return;
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();

      // Sun rotation & corona shimmer
      sunGroup.rotation.y += dt * 0.045;
      coronaMat.uniforms.uTime.value = elapsed;

      // Subtle starfield & belt drift
      stars.rotation.y += dt * 0.003;
      asteroidBelt.rotation.y += dt * 0.008;
      kuiperBelt.rotation.y += dt * 0.0022;

      const mode = orbitalModeRef.current;
      const isTrueScale = sizeScaleRef.current === 'true';

      Object.values(planetRuntimes).forEach((rt) => {
        // Axial spin
        rt.spinGroup.rotation.y += dt * rt.data.visualRotationSpeed * 0.35;
        if (rt.cloudMesh) {
          const cloudSpeed = rt.data.id === 'venus' ? -0.14 : rt.data.id === 'earth' ? 0.2 : 0.16;
          rt.cloudMesh.rotation.y += dt * cloudSpeed;
        }

        // Update hero moons (elliptical + retrograde support)
        if (rt.moonsRoot.visible) {
          const orbitScale = isTrueScale ? Math.max(rt.currentScaleFactor * 0.72, 0.34) : 1;
          rt.moonRuntimes.forEach((mRt) => {
            mRt.angle += dt * mRt.data.visualOrbitSpeed * 0.48;
            const a = mRt.baseOrbitRadius * orbitScale;
            const e = mRt.data.eccentricity;
            const b = a * Math.sqrt(Math.max(0.15, 1 - e * e));
            const focusOffset = a * e;
            mRt.anchor.position.set(
              Math.cos(mRt.angle) * a - focusOffset,
              0,
              Math.sin(mRt.angle) * b
            );
            mRt.meshGroup.rotation.y += dt * 0.28;
          });

          // Update minor/irregular confirmed moon InstancedMesh swarm
          if (rt.minorSwarm) {
            const swarm = rt.minorSwarm;
            for (let i = 0; i < swarm.orbiters.length; i++) {
              const o = swarm.orbiters[i];
              o.angle += dt * o.speed * 0.38;
              const x0 = Math.cos(o.angle) * o.radius;
              const z0 = Math.sin(o.angle) * o.radius;
              const y = Math.sin(o.angle + o.nodeAngle) * o.radius * Math.sin(o.inclination);
              minorDummy.position.set(x0, y, z0);
              minorDummy.rotation.set(o.spin * elapsed, o.angle, 0);
              minorDummy.scale.set(o.scaleX, o.scaleY, o.scaleZ);
              minorDummy.updateMatrix();
              swarm.mesh.setMatrixAt(i, minorDummy.matrix);
            }
            swarm.mesh.instanceMatrix.needsUpdate = true;
          }
        }

        // Host planet heliocentric orbit
        if (mode === 'simplified') {
          orbitTargetVec.set(
            Math.cos(rt.simplifiedAngle) * rt.simplifiedRadius,
            0,
            Math.sin(rt.simplifiedAngle) * rt.simplifiedRadius
          );
          const alpha = 1 - Math.exp(-dt * 4.5);
          rt.anchor.position.lerp(orbitTargetVec, alpha);
        } else {
          rt.orbitAngle += dt * rt.data.visualOrbitSpeed * 0.22;
          orbitTargetVec.set(
            Math.cos(rt.orbitAngle) * rt.realisticRadius,
            0,
            Math.sin(rt.orbitAngle) * rt.realisticRadius
          );
          rt.anchor.position.copy(orbitTargetVec);
        }
      });

      // Spacecraft smooth interplanetary flyby path
      const scT = elapsed * 0.14;
      scNextPos.set(
        Math.cos(scT) * 21.5 + Math.sin(scT * 2.0) * 3.8,
        Math.sin(scT * 1.5) * 3.6 + 1.4,
        Math.sin(scT) * 16.5 - Math.cos(scT * 0.5) * 4.0
      );
      spacecraftRoot.position.copy(scNextPos);
      scDir.copy(scNextPos).sub(scPrevPos);
      if (scDir.lengthSq() > 0.000001) {
        scLookTarget.copy(scNextPos).add(scDir);
        spacecraftModelGroup.lookAt(scLookTarget);
      }
      scPrevPos.copy(scNextPos);

      trailAccum += dt;
      if (trailAccum > 0.07) {
        trailAccum = 0;
        trailPositions[trailIndex * 3] = scNextPos.x;
        trailPositions[trailIndex * 3 + 1] = scNextPos.y;
        trailPositions[trailIndex * 3 + 2] = scNextPos.z;
        trailIndex = (trailIndex + 1) % trailCount;
        trailGeo.attributes.position.needsUpdate = true;
      }

      if (activeTrackObj && !cameraTransitioning) {
        activeTrackObj.getWorldPosition(liveTrackPos);
        deltaTrack.copy(liveTrackPos).sub(lastFocusWorldPos);
        if (deltaTrack.lengthSq() > 0.00000001) {
          controls.target.add(deltaTrack);
          camera.position.add(deltaTrack);
          lastFocusWorldPos.copy(liveTrackPos);
        }
      }

      if (!cameraTransitioning) {
        controls.update();
      }

      if (highQualityRef.current) {
        composer.render();
      } else {
        renderer.render(scene, camera);
      }
    };

    animate();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      cancelAllCameraTweens();
      window.removeEventListener('resize', handleResize);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      controls.removeEventListener('start', handleUserInteract);
      renderer.domElement.removeEventListener('wheel', handleUserInteract);
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('pointerup', handlePointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
      controls.dispose();
      composer.dispose();
      disposeObject3D(scene);
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      sceneApiRef.current = null;
    };
  }, []);

  const didMountFocusRef = useRef(false);
  useEffect(() => {
    if (!didMountFocusRef.current) {
      didMountFocusRef.current = true;
      if (selectedTarget === 'overview' && resetSignal === 0) {
        return;
      }
    }
    sceneApiRef.current?.focusTarget(selectedTarget, false);
  }, [selectedTarget, resetSignal]);

  useEffect(() => {
    sceneApiRef.current?.applyOrbitalMode(orbitalMode);
  }, [orbitalMode]);

  useEffect(() => {
    sceneApiRef.current?.applyShowOrbits(showOrbits);
  }, [showOrbits]);

  useEffect(() => {
    sceneApiRef.current?.applyShowMoons(showMoons);
  }, [showMoons]);

  useEffect(() => {
    sceneApiRef.current?.applySizeScale(sizeScale);
  }, [sizeScale]);

  useEffect(() => {
    sceneApiRef.current?.applyQuality(highQuality);
  }, [highQuality]);

  if (webglError) {
    return (
      <div className="fixed inset-0 flex flex-col items-center justify-center bg-[#03050d] px-6 text-center">
        <div className="solaris-glass max-w-md rounded-3xl p-8">
          <p className="font-mono text-xs uppercase tracking-[0.22em] text-[#4da3ff]">
            WebGL Unavailable
          </p>
          <h2 className="mt-3 text-xl font-semibold text-white">
            3D Planetarium Context Required
          </h2>
          <p className="mt-2 text-sm text-[#a8b4c8]">{webglError}</p>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 z-0 h-full w-full select-none bg-[#03050d]"
      aria-label="Interactive 3D Solar System Canvas"
    >
      {contextLost && (
        <div
          role="status"
          aria-live="polite"
          className="absolute inset-0 z-10 flex items-center justify-center bg-[#03050d]/92 px-6 text-center backdrop-blur-sm"
        >
          <div className="solaris-glass max-w-sm rounded-3xl p-6">
            <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#ffc857]">
              WebGL Context Interrupted
            </p>
            <h2 className="mt-2 text-lg font-semibold text-white">
              Restoring 3D Planetarium...
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-[#a8b4c8]">
              Your browser temporarily paused the graphics context. Rendering will resume
              automatically when restored.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
