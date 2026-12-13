/**
 * Centralized 3D Asset Configuration for SOLARIS.
 *
 * All GLB models originate from the user's Blender Solar System scene
 * (D:\sarim\1\Untitled.blend) with procedural Blender shaders baked onto
 * each mesh's original UVMap and origins normalized for browser WebGL.
 */

export type CelestialAssetId =
  | 'sun'
  | 'mercury'
  | 'venus'
  | 'earth'
  | 'moon'
  | 'mars'
  | 'jupiter'
  | 'saturn'
  | 'saturn_rings'
  | 'uranus'
  | 'neptune'
  | 'spacecraft';

export interface CelestialAssetEntry {
  id: CelestialAssetId;
  label: string;
  glbPath: string;
  /** Original Blender object name */
  blenderObjectName: string;
  /** Original Blender material name(s) */
  blenderMaterials: string[];
  /** Visual radius in the Three.js scene (not to astronomical scale) */
  sceneRadius: number;
  /** Whether the asset is deferred/lazy-loaded after core solar system boot */
  priority: 'critical' | 'standard' | 'deferred';
  /** Scientifically matched fallback hex color while GLB streams or on failure */
  fallbackColor: string;
  /** Optional subtle atmosphere rim color */
  atmosphereColor?: string;
}

export const CELESTIAL_ASSETS: Record<CelestialAssetId, CelestialAssetEntry> = {
  sun: {
    id: 'sun',
    label: 'Sun',
    glbPath: '/assets/sun/sun.glb',
    blenderObjectName: 'Sun',
    blenderMaterials: ['Sun_Photorealistic'],
    sceneRadius: 4.2,
    priority: 'critical',
    fallbackColor: '#ff9d2e',
  },
  mercury: {
    id: 'mercury',
    label: 'Mercury',
    glbPath: '/assets/planets/mercury.glb',
    blenderObjectName: 'Mercury',
    blenderMaterials: ['Mercury_Photorealistic'],
    sceneRadius: 0.48,
    priority: 'critical',
    fallbackColor: '#9b9a98',
  },
  venus: {
    id: 'venus',
    label: 'Venus',
    glbPath: '/assets/planets/venus.glb',
    blenderObjectName: 'Venus',
    blenderMaterials: ['Venus_Photorealistic'],
    sceneRadius: 0.86,
    priority: 'critical',
    fallbackColor: '#dfb872',
    atmosphereColor: '#f5d48a',
  },
  earth: {
    id: 'earth',
    label: 'Earth',
    glbPath: '/assets/planets/earth.glb',
    blenderObjectName: 'Earth',
    blenderMaterials: ['Earth_Photorealistic'],
    sceneRadius: 0.96,
    priority: 'critical',
    fallbackColor: '#2a6fb8',
    atmosphereColor: '#4da3ff',
  },
  moon: {
    id: 'moon',
    label: 'Moon',
    glbPath: '/assets/moon/moon.glb',
    blenderObjectName: 'Moon',
    blenderMaterials: ['Moon_Photorealistic'],
    sceneRadius: 0.27,
    priority: 'standard',
    fallbackColor: '#b7b9be',
  },
  mars: {
    id: 'mars',
    label: 'Mars',
    glbPath: '/assets/planets/mars.glb',
    blenderObjectName: 'Mars',
    blenderMaterials: ['Mars_Photorealistic'],
    sceneRadius: 0.62,
    priority: 'critical',
    fallbackColor: '#c95632',
    atmosphereColor: '#e87d56',
  },
  jupiter: {
    id: 'jupiter',
    label: 'Jupiter',
    glbPath: '/assets/planets/jupiter.glb',
    blenderObjectName: 'Jupiter',
    blenderMaterials: ['Jupiter_Photorealistic'],
    sceneRadius: 2.35,
    priority: 'standard',
    fallbackColor: '#c99b72',
    atmosphereColor: '#e3bb93',
  },
  saturn: {
    id: 'saturn',
    label: 'Saturn',
    glbPath: '/assets/planets/saturn.glb',
    blenderObjectName: 'Saturn',
    blenderMaterials: ['Saturn_Photorealistic'],
    sceneRadius: 1.95,
    priority: 'standard',
    fallbackColor: '#dfc896',
    atmosphereColor: '#efe0b8',
  },
  saturn_rings: {
    id: 'saturn_rings',
    label: 'Saturn Rings',
    glbPath: '/assets/planets/saturn_rings.glb',
    blenderObjectName: 'Saturn_Rings',
    blenderMaterials: ['Saturn_Rings_Photorealistic'],
    sceneRadius: 3.4,
    priority: 'standard',
    fallbackColor: '#d4c3a3',
  },
  uranus: {
    id: 'uranus',
    label: 'Uranus',
    glbPath: '/assets/planets/uranus.glb',
    blenderObjectName: 'Uranus',
    blenderMaterials: ['Uranus_Photorealistic'],
    sceneRadius: 1.25,
    priority: 'deferred',
    fallbackColor: '#8ad4e2',
    atmosphereColor: '#9fe6f2',
  },
  neptune: {
    id: 'neptune',
    label: 'Neptune',
    glbPath: '/assets/planets/neptune.glb',
    blenderObjectName: 'Neptune',
    blenderMaterials: ['Neptune_Photorealistic'],
    sceneRadius: 1.2,
    priority: 'deferred',
    fallbackColor: '#3665d6',
    atmosphereColor: '#4d82ff',
  },
  spacecraft: {
    id: 'spacecraft',
    label: 'Solaris Voyager Probe',
    glbPath: '/assets/spacecraft/spacecraft.glb',
    blenderObjectName: 'Spacecraft',
    blenderMaterials: ['Spacecraft_Photorealistic', 'Engine_Glow_Photorealistic'],
    sceneRadius: 0.75,
    priority: 'deferred',
    fallbackColor: '#7c8ba1',
  },
};

export const PLANET_ORDER = [
  'mercury',
  'venus',
  'earth',
  'mars',
  'jupiter',
  'saturn',
  'uranus',
  'neptune',
] as const;

export type PlanetId = (typeof PLANET_ORDER)[number];
