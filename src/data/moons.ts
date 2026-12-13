import type { PlanetId } from '@/config/assets';
import { PLANET_MAP } from '@/data/planets';

export type MoonTexturePreset =
  | 'luna'
  | 'phobos'
  | 'deimos'
  | 'io'
  | 'europa'
  | 'ganymede'
  | 'callisto'
  | 'amalthea'
  | 'titan'
  | 'enceladus'
  | 'iapetus'
  | 'rhea'
  | 'dione'
  | 'tethys'
  | 'mimas'
  | 'hyperion'
  | 'phoebe'
  | 'triton'
  | 'miranda'
  | 'ariel'
  | 'umbriel'
  | 'titania'
  | 'oberon'
  | 'icy_cratered'
  | 'rocky_dark'
  | 'rocky_red';

export interface MoonData {
  id: string;
  name: string;
  parentPlanet: PlanetId;
  /** True mean diameter in kilometers (NASA/JPL) */
  diameterKm: number;
  /** Mean orbital distance from host planet center in km */
  semiMajorAxisKm: number;
  /** Orbital period in Earth days (negative denotes retrograde orbit) */
  orbitalPeriodDays: number;
  /** Orbital inclination relative to planet equator / Laplace plane in degrees */
  inclinationDeg: number;
  /** Visual orbital eccentricity (subtle for inner, higher for irregulars) */
  eccentricity: number;
  /** Whether the body is notably irregular (non-spherical) */
  irregular?: boolean;
  /** Base albedo color for fallback & orbit tint */
  colorHex: string;
  /** Optional atmosphere rim color (e.g., Titan) */
  atmosphereColor?: string;
  /** Optional south-polar geyser plume glow (e.g., Enceladus) */
  hasPlume?: boolean;
  /** Procedural PBR surface preset */
  texturePreset: MoonTexturePreset;
  /** Whether this moon uses the Blender moon.glb model */
  useBlenderGlb?: boolean;
  tagline: string;
  description: string;
  facts: string[];
  /** Visual orbit distance in parent's local units (showcase mode) */
  visualOrbitRadius: number;
  /** Starting orbital angle in radians */
  initialAngle: number;
  /** Visual orbital speed multiplier */
  visualOrbitSpeed: number;
  /** Display rank (1 = primary) */
  rank: number;
}

/** Earth's Moon diameter for percentage comparisons */
export const LUNA_DIAMETER_KM = 3474.8;

/** Jupiter diameter used as the anchor for True Relative Size scaling */
export const JUPITER_DIAMETER_KM = 139_820;

/** Reference scene radius for Jupiter when Size Scale = "true" */
export const TRUE_SCALE_JUPITER_RADIUS = 3.2;

/**
 * Returns a planet's radius scaled strictly proportionally to its true diameter.
 * Jupiter (139,820 km) -> 3.20 units, Earth (12,742 km) -> 0.292 units, Mercury -> 0.112 units.
 */
export function getTrueScalePlanetRadius(planetId: PlanetId): number {
  const planet = PLANET_MAP[planetId];
  return (planet.diameterKm / JUPITER_DIAMETER_KM) * TRUE_SCALE_JUPITER_RADIUS;
}

/**
 * Computes a moon's display radius scaled down from its true diameter relative
 * to its host planet's active scene radius.
 * - In `true` mode: exact mathematical ratio (tiny moons get a subtle visibility floor of 0.008 units).
 * - In `showcase` mode: keeps true relative ordering & ratios for large moons,
 *   with a readable minimum floor so small named moons like Phobos or Mimas remain tappable & visible.
 */
export function getMoonDisplayRadius(
  moon: MoonData,
  hostSceneRadius: number,
  sizeScale: 'showcase' | 'true'
): number {
  const hostDiameter = PLANET_MAP[moon.parentPlanet].diameterKm;
  const trueRatioRadius = (moon.diameterKm / hostDiameter) * hostSceneRadius;

  if (sizeScale === 'true') {
    return Math.max(trueRatioRadius, 0.008);
  }
  // Showcase mode: preserve accurate ratios for major moons while applying a gentle floor for small ones
  return Math.max(trueRatioRadius, Math.min(hostSceneRadius * 0.068, 0.095));
}

export const HERO_MOONS: MoonData[] = [
  // ===================== EARTH (1 / 1 confirmed) =====================
  {
    id: 'luna',
    name: 'Moon (Luna)',
    parentPlanet: 'earth',
    diameterKm: 3474.8,
    semiMajorAxisKm: 384_400,
    orbitalPeriodDays: 27.32,
    inclinationDeg: 5.14,
    eccentricity: 0.055,
    colorHex: '#b7b9be',
    texturePreset: 'luna',
    useBlenderGlb: true,
    tagline: 'Earth’s tidally locked companion',
    description:
      'Earth’s only natural satellite, formed ~4.5 billion years ago from debris ejected after a Mars-sized protoplanet collided with early Earth.',
    facts: [
      'Unusually large compared to its host planet — roughly 27.3% of Earth’s diameter.',
      'Stabilizes Earth’s 23.4° axial tilt, keeping long-term climate cycles steady.',
      'Recedes from Earth at ~3.8 cm every year due to tidal friction.',
    ],
    visualOrbitRadius: 2.18,
    initialAngle: 0.8,
    visualOrbitSpeed: 0.65,
    rank: 1,
  },

  // ===================== MARS (2 / 2 confirmed) =====================
  {
    id: 'phobos',
    name: 'Phobos',
    parentPlanet: 'mars',
    diameterKm: 22.5,
    semiMajorAxisKm: 9376,
    orbitalPeriodDays: 0.319,
    inclinationDeg: 1.09,
    eccentricity: 0.015,
    irregular: true,
    colorHex: '#8c7a6b',
    texturePreset: 'phobos',
    tagline: 'Doomed inner moon skimming Mars',
    description:
      'The larger and closer of Mars’s two irregular moons, scarred by the 9-km Stickney crater and slowly spiraling inward toward the Red Planet.',
    facts: [
      'Orbits Mars faster than Mars rotates — rising in the west and setting in the east twice each Martian day.',
      'Orbits just ~6,000 km above the Martian surface, closer than any other known moon.',
      'Expected to either shatter into a ring or crash into Mars in ~50 million years.',
    ],
    visualOrbitRadius: 1.18,
    initialAngle: 1.2,
    visualOrbitSpeed: 1.6,
    rank: 1,
  },
  {
    id: 'deimos',
    name: 'Deimos',
    parentPlanet: 'mars',
    diameterKm: 12.4,
    semiMajorAxisKm: 23_463,
    orbitalPeriodDays: 1.263,
    inclinationDeg: 0.93,
    eccentricity: 0.0003,
    irregular: true,
    colorHex: '#a39181',
    texturePreset: 'deimos',
    tagline: 'Distant smooth-regolith asteroid moon',
    description:
      'A tiny, lumpy moon orbiting farther from Mars than Phobos, blanketed in fine dusty regolith that softens its impact craters.',
    facts: [
      'Mean diameter is only 12.4 km — small enough to fit inside a major city.',
      'Surface gravity is so weak (~0.003 m/s²) that a human could almost jump into escape velocity.',
      'Gradually drifting away from Mars over millions of years.',
    ],
    visualOrbitRadius: 1.72,
    initialAngle: 3.9,
    visualOrbitSpeed: 0.85,
    rank: 2,
  },

  // ===================== JUPITER (8 hero + 87 minor = 95 confirmed) =====================
  {
    id: 'metis',
    name: 'Metis',
    parentPlanet: 'jupiter',
    diameterKm: 43,
    semiMajorAxisKm: 128_000,
    orbitalPeriodDays: 0.295,
    inclinationDeg: 0.06,
    eccentricity: 0.0002,
    irregular: true,
    colorHex: '#8e7f74',
    texturePreset: 'rocky_dark',
    tagline: 'Innermost ring-feeding moon',
    description:
      'Jupiter’s innermost known moon, whipping around the gas giant inside its faint main ring faster than Jupiter spins.',
    facts: [
      'Completes an entire orbit around Jupiter in just 7 hours 4 minutes.',
      'Helps replenish dust particles for Jupiter’s gossamer main ring.',
    ],
    visualOrbitRadius: 2.95,
    initialAngle: 0.2,
    visualOrbitSpeed: 1.85,
    rank: 8,
  },
  {
    id: 'amalthea',
    name: 'Amalthea',
    parentPlanet: 'jupiter',
    diameterKm: 167,
    semiMajorAxisKm: 181_366,
    orbitalPeriodDays: 0.498,
    inclinationDeg: 0.37,
    eccentricity: 0.003,
    irregular: true,
    colorHex: '#9c5c4b',
    texturePreset: 'rocky_red',
    tagline: 'Crimson porous inner moon',
    description:
      'An irregularly shaped, reddish-brown moon inside Io’s orbit, likely formed as a porous pile of water ice and dark dusty rock.',
    facts: [
      'One of the reddest objects in the Solar System, dusted by sulfur from Io.',
      'Radiates more heat than it receives from the Sun due to Jupiter’s tidal flexing and radiation.',
    ],
    visualOrbitRadius: 3.3,
    initialAngle: 2.1,
    visualOrbitSpeed: 1.45,
    rank: 5,
  },
  {
    id: 'thebe',
    name: 'Thebe',
    parentPlanet: 'jupiter',
    diameterKm: 98.6,
    semiMajorAxisKm: 221_889,
    orbitalPeriodDays: 0.675,
    inclinationDeg: 1.07,
    eccentricity: 0.017,
    irregular: true,
    colorHex: '#8b7365',
    texturePreset: 'rocky_red',
    tagline: 'Cratered shepherd of the gossamer ring',
    description:
      'The outermost of Jupiter’s four inner moons, marked by the massive impact crater Zethus stretching nearly 40 km across.',
    facts: [
      'Orbits inside Jupiter’s intense radiation belts.',
      'Feeds fine debris into Jupiter’s Thebe gossamer ring.',
    ],
    visualOrbitRadius: 3.62,
    initialAngle: 4.5,
    visualOrbitSpeed: 1.2,
    rank: 7,
  },
  {
    id: 'io',
    name: 'Io',
    parentPlanet: 'jupiter',
    diameterKm: 3643.2,
    semiMajorAxisKm: 421_700,
    orbitalPeriodDays: 1.769,
    inclinationDeg: 0.05,
    eccentricity: 0.004,
    colorHex: '#e6c84f',
    texturePreset: 'io',
    tagline: 'Most volcanically active world known',
    description:
      'The innermost Galilean moon, relentlessly squeezed by tidal forces from Jupiter, Europa, and Ganymede into hundreds of erupting sulfur volcanoes.',
    facts: [
      'Over 400 active volcanoes continuously resurface Io with yellow, orange, and black sulfur.',
      'Locked in a 4:2:1 Laplace orbital resonance with Europa and Ganymede.',
      'Slightly larger than Earth’s Moon.',
    ],
    visualOrbitRadius: 4.18,
    initialAngle: 0.7,
    visualOrbitSpeed: 0.92,
    rank: 3,
  },
  {
    id: 'europa',
    name: 'Europa',
    parentPlanet: 'jupiter',
    diameterKm: 3121.6,
    semiMajorAxisKm: 671_034,
    orbitalPeriodDays: 3.551,
    inclinationDeg: 0.47,
    eccentricity: 0.009,
    colorHex: '#d9cbb8',
    texturePreset: 'europa',
    tagline: 'Fractured ice shell over a global ocean',
    description:
      'A gleaming icy Galilean moon crisscrossed by reddish-brown cracks, concealing a vast salty liquid water ocean twice the volume of Earth’s oceans.',
    facts: [
      'One of the smoothest solid surfaces in the Solar System, constantly resurfaced by ice tectonics.',
      'Prime candidate for extraterrestrial microbial life in its deep subsurface ocean.',
    ],
    visualOrbitRadius: 4.88,
    initialAngle: 2.35,
    visualOrbitSpeed: 0.68,
    rank: 4,
  },
  {
    id: 'ganymede',
    name: 'Ganymede',
    parentPlanet: 'jupiter',
    diameterKm: 5268.2,
    semiMajorAxisKm: 1_070_412,
    orbitalPeriodDays: 7.155,
    inclinationDeg: 0.2,
    eccentricity: 0.001,
    colorHex: '#9d958c',
    texturePreset: 'ganymede',
    tagline: 'Largest moon in the Solar System',
    description:
      'Larger than the planet Mercury and the only moon known to generate its own intrinsic magnetic field, painted with dark ancient craters and bright grooved ice.',
    facts: [
      'At 5,268 km diameter, Ganymede is ~8% wider than Mercury.',
      'Its magnetic field produces faint auroral belts near its north and south poles.',
    ],
    visualOrbitRadius: 5.72,
    initialAngle: 4.15,
    visualOrbitSpeed: 0.48,
    rank: 1,
  },
  {
    id: 'callisto',
    name: 'Callisto',
    parentPlanet: 'jupiter',
    diameterKm: 4820.6,
    semiMajorAxisKm: 1_882_709,
    orbitalPeriodDays: 16.689,
    inclinationDeg: 0.19,
    eccentricity: 0.007,
    colorHex: '#6c665f',
    texturePreset: 'callisto',
    tagline: 'Ancient heavily cratered ice-rock world',
    description:
      'The outermost Galilean moon, bearing the oldest and most heavily cratered surface in the Solar System outside Jupiter’s harshest radiation zone.',
    facts: [
      'Nearly the size of Mercury (99% of Mercury’s diameter).',
      'Multiring basin Valhalla spans nearly 3,800 km across.',
    ],
    visualOrbitRadius: 6.68,
    initialAngle: 5.6,
    visualOrbitSpeed: 0.34,
    rank: 2,
  },
  {
    id: 'himalia',
    name: 'Himalia',
    parentPlanet: 'jupiter',
    diameterKm: 170,
    semiMajorAxisKm: 11_461_000,
    orbitalPeriodDays: 250.56,
    inclinationDeg: 27.5,
    eccentricity: 0.162,
    irregular: true,
    colorHex: '#7d7a76',
    texturePreset: 'rocky_dark',
    tagline: 'Largest irregular outer moon of Jupiter',
    description:
      'A dark, captured carbonaceous asteroid leading the largest group of Jupiter’s outer prograde irregular satellites.',
    facts: [
      'Orbits more than 11 million km from Jupiter on a steeply tilted path.',
      'Likely part of a larger asteroid that fragmented upon capture.',
    ],
    visualOrbitRadius: 7.65,
    initialAngle: 1.4,
    visualOrbitSpeed: 0.18,
    rank: 6,
  },

  // ===================== SATURN (10 hero + 136 minor = 146 confirmed) =====================
  {
    id: 'janus',
    name: 'Janus',
    parentPlanet: 'saturn',
    diameterKm: 179,
    semiMajorAxisKm: 151_460,
    orbitalPeriodDays: 0.695,
    inclinationDeg: 0.16,
    eccentricity: 0.007,
    irregular: true,
    colorHex: '#b9b4ac',
    texturePreset: 'icy_cratered',
    tagline: 'Co-orbital ring-edge shepherd',
    description:
      'A potato-shaped icy moon that shares nearly the exact same orbit as Epimetheus, gravitationally swapping inner and outer tracks every four years.',
    facts: [
      'Orbits only 50 km away from Epimetheus’s orbital path — they dance around each other every 4 years.',
      'Very low density (~0.63 g/cm³), indicating a porous rubble-pile interior.',
    ],
    visualOrbitRadius: 3.72,
    initialAngle: 0.35,
    visualOrbitSpeed: 1.25,
    rank: 9,
  },
  {
    id: 'mimas',
    name: 'Mimas',
    parentPlanet: 'saturn',
    diameterKm: 396.4,
    semiMajorAxisKm: 185_539,
    orbitalPeriodDays: 0.942,
    inclinationDeg: 1.57,
    eccentricity: 0.02,
    colorHex: '#c9c6c1',
    texturePreset: 'mimas',
    tagline: 'Home to the giant Herschel crater',
    description:
      'A tiny icy moon sculpted by the 139-km Herschel crater — a third as wide as Mimas itself — creating an unmistakable Death Star silhouette.',
    facts: [
      'Smallest known astronomical body rounded into a sphere primarily by self-gravity.',
      'Carves the iconic Cassini Division gap in Saturn’s rings via orbital resonance.',
    ],
    visualOrbitRadius: 4.18,
    initialAngle: 1.9,
    visualOrbitSpeed: 0.96,
    rank: 7,
  },
  {
    id: 'enceladus',
    name: 'Enceladus',
    parentPlanet: 'saturn',
    diameterKm: 504.2,
    semiMajorAxisKm: 237_948,
    orbitalPeriodDays: 1.37,
    inclinationDeg: 0.02,
    eccentricity: 0.005,
    colorHex: '#edf4fc',
    atmosphereColor: '#a8dcff',
    hasPlume: true,
    texturePreset: 'enceladus',
    tagline: 'Bright icy world erupting water geysers',
    description:
      'One of the most reflective bodies in the Solar System, venting supersonic plumes of water ice and organic molecules from fractures at its south pole.',
    facts: [
      'Fresh snow-white ice reflects over 99% of incoming sunlight.',
      'Its south-polar geysers directly create and feed Saturn’s wide, misty E ring.',
      'Hydrothermal vents on its ocean floor could support microbial life.',
    ],
    visualOrbitRadius: 4.66,
    initialAngle: 3.1,
    visualOrbitSpeed: 0.78,
    rank: 6,
  },
  {
    id: 'tethys',
    name: 'Tethys',
    parentPlanet: 'saturn',
    diameterKm: 1062.2,
    semiMajorAxisKm: 294_619,
    orbitalPeriodDays: 1.888,
    inclinationDeg: 1.12,
    eccentricity: 0.0001,
    colorHex: '#dad9d5',
    texturePreset: 'tethys',
    tagline: 'Icy sphere sliced by a 2,000-km canyon',
    description:
      'Composed almost purely of water ice, Tethys is marked by the colossal Odysseus crater and the sweeping rift valley Ithaca Chasma.',
    facts: [
      'Ithaca Chasma wraps three-quarters of the way around the entire moon.',
      'Shares its orbit with two tiny Trojan moons, Telesto and Calypso.',
    ],
    visualOrbitRadius: 5.15,
    initialAngle: 4.7,
    visualOrbitSpeed: 0.64,
    rank: 5,
  },
  {
    id: 'dione',
    name: 'Dione',
    parentPlanet: 'saturn',
    diameterKm: 1122.8,
    semiMajorAxisKm: 377_396,
    orbitalPeriodDays: 2.737,
    inclinationDeg: 0.02,
    eccentricity: 0.002,
    colorHex: '#cfd1d4',
    texturePreset: 'dione',
    tagline: 'Wispy ice cliffs & fractured plains',
    description:
      'A dense icy moon patterned with dazzling bright ice cliffs called wispy terrain, formed by ancient tectonic fracturing.',
    facts: [
      'Two-thirds water ice surrounding a rocky core roughly a third of its radius.',
      'Possesses a very tenuous oxygen exosphere detected by NASA’s Cassini.',
    ],
    visualOrbitRadius: 5.65,
    initialAngle: 0.9,
    visualOrbitSpeed: 0.54,
    rank: 4,
  },
  {
    id: 'rhea',
    name: 'Rhea',
    parentPlanet: 'saturn',
    diameterKm: 1527.6,
    semiMajorAxisKm: 527_108,
    orbitalPeriodDays: 4.518,
    inclinationDeg: 0.35,
    eccentricity: 0.001,
    colorHex: '#c8c7c4',
    texturePreset: 'rhea',
    tagline: 'Saturn’s second-largest icy moon',
    description:
      'A crisp, bright, heavily cratered icy world exhibiting brilliant radial ice rays and faint wisps of tectonic fractures.',
    facts: [
      'Roughly 75% water ice and 25% silicate rock.',
      'Has a thin, faint exosphere of oxygen and carbon dioxide.',
    ],
    visualOrbitRadius: 6.22,
    initialAngle: 2.6,
    visualOrbitSpeed: 0.43,
    rank: 2,
  },
  {
    id: 'titan',
    name: 'Titan',
    parentPlanet: 'saturn',
    diameterKm: 5149.5,
    semiMajorAxisKm: 1_221_870,
    orbitalPeriodDays: 15.945,
    inclinationDeg: 0.35,
    eccentricity: 0.029,
    colorHex: '#dda85a',
    atmosphereColor: '#f2a64c',
    texturePreset: 'titan',
    tagline: 'Orange haze world of methane seas',
    description:
      'Saturn’s colossal moon and the only moon with a thick atmosphere — hosting rainstorms, rivers, and entire seas of liquid methane and ethane.',
    facts: [
      'Larger than the planet Mercury and second only to Ganymede among all moons.',
      'Surface atmospheric pressure is 1.45× Earth’s, making winged flight surprisingly easy.',
      'Target of NASA’s Dragonfly nuclear-powered rotorcraft mission.',
    ],
    visualOrbitRadius: 7.25,
    initialAngle: 4.2,
    visualOrbitSpeed: 0.31,
    rank: 1,
  },
  {
    id: 'hyperion',
    name: 'Hyperion',
    parentPlanet: 'saturn',
    diameterKm: 270,
    semiMajorAxisKm: 1_481_009,
    orbitalPeriodDays: 21.276,
    inclinationDeg: 0.43,
    eccentricity: 0.123,
    irregular: true,
    colorHex: '#b2a696',
    texturePreset: 'hyperion',
    tagline: 'Sponge-like chaotically tumbling moon',
    description:
      'A deeply porous, pockmarked irregular moon whose rotation tumbles chaotically rather than locking onto a stable axis.',
    facts: [
      'Looks like a giant celestial sea sponge due to deep dark-floored craters.',
      'Density is roughly half that of liquid water (~0.55 g/cm³).',
    ],
    visualOrbitRadius: 7.92,
    initialAngle: 5.5,
    visualOrbitSpeed: 0.25,
    rank: 8,
  },
  {
    id: 'iapetus',
    name: 'Iapetus',
    parentPlanet: 'saturn',
    diameterKm: 1469.0,
    semiMajorAxisKm: 3_560_820,
    orbitalPeriodDays: 79.321,
    inclinationDeg: 15.47,
    eccentricity: 0.029,
    colorHex: '#9c8b78',
    texturePreset: 'iapetus',
    tagline: 'Two-tone walnut moon with giant ridge',
    description:
      'Famous for its extreme yin-yang contrast — one hemisphere dark as coal, the other bright as snow — encircled by a 20-km-high equatorial mountain ridge.',
    facts: [
      'Orbits on a steep 15.5° incline, allowing Cassini to view Saturn’s rings from dramatic angles.',
      'Its dark leading hemisphere collects dust blown inward from outer retrograde moons.',
    ],
    visualOrbitRadius: 8.68,
    initialAngle: 1.1,
    visualOrbitSpeed: 0.18,
    rank: 3,
  },
  {
    id: 'phoebe',
    name: 'Phoebe',
    parentPlanet: 'saturn',
    diameterKm: 213,
    semiMajorAxisKm: 12_947_780,
    orbitalPeriodDays: -550.31,
    inclinationDeg: 175.2,
    eccentricity: 0.163,
    irregular: true,
    colorHex: '#5a5652',
    texturePreset: 'phoebe',
    tagline: 'Backward-orbiting Kuiper belt captive',
    description:
      'A dark, ancient retrograde moon captured from the outer Solar System, responsible for creating Saturn’s vast, ghostly Phoebe ring.',
    facts: [
      'Orbits Saturn backward (retrograde) nearly 13 million km out.',
      'Dust knocked off Phoebe drifts inward and darkens the leading face of Iapetus.',
    ],
    visualOrbitRadius: 9.45,
    initialAngle: 3.7,
    visualOrbitSpeed: -0.13,
    rank: 10,
  },

  // ===================== URANUS (6 hero + 22 minor = 28 confirmed) =====================
  {
    id: 'puck',
    name: 'Puck',
    parentPlanet: 'uranus',
    diameterKm: 162,
    semiMajorAxisKm: 86_004,
    orbitalPeriodDays: 0.762,
    inclinationDeg: 0.32,
    eccentricity: 0.0001,
    irregular: true,
    colorHex: '#7d8388',
    texturePreset: 'rocky_dark',
    tagline: 'Dark inner shepherd moon',
    description:
      'The largest of Uranus’s inner moons discovered by Voyager 2, orbiting just outside the planet’s delicate dark rings.',
    facts: [
      'Slightly potato-shaped and darker than carbon-rich asteroids.',
      'Named after the mischievous sprite from Shakespeare’s A Midsummer Night’s Dream.',
    ],
    visualOrbitRadius: 2.38,
    initialAngle: 0.6,
    visualOrbitSpeed: 1.05,
    rank: 6,
  },
  {
    id: 'miranda',
    name: 'Miranda',
    parentPlanet: 'uranus',
    diameterKm: 471.6,
    semiMajorAxisKm: 129_390,
    orbitalPeriodDays: 1.413,
    inclinationDeg: 4.23,
    eccentricity: 0.001,
    colorHex: '#b9bfc4',
    texturePreset: 'miranda',
    tagline: 'Frankenstein moon of giant cliffs',
    description:
      'A tiny patchwork moon boasting Verona Rupes — a staggering 20-km-high ice cliff, the tallest known canyon wall in the Solar System.',
    facts: [
      'Jumping off Verona Rupes would take nearly 12 minutes to fall in Miranda’s low gravity.',
      'Its chaotic chevron-shaped coronae hint at past catastrophic shattering and re-assembly.',
    ],
    visualOrbitRadius: 2.78,
    initialAngle: 2.0,
    visualOrbitSpeed: 0.78,
    rank: 5,
  },
  {
    id: 'ariel',
    name: 'Ariel',
    parentPlanet: 'uranus',
    diameterKm: 1157.8,
    semiMajorAxisKm: 191_020,
    orbitalPeriodDays: 2.52,
    inclinationDeg: 0.26,
    eccentricity: 0.001,
    colorHex: '#ccd0d4',
    texturePreset: 'ariel',
    tagline: 'Brightest & youngest Uranian moon',
    description:
      'Etched with sweeping canyons and smooth icy floors, Ariel appears to have undergone intense geological resurfacing compared to its darker siblings.',
    facts: [
      'Brightest of Uranus’s five major moons.',
      'Carved by fault canyons hundreds of kilometers long.',
    ],
    visualOrbitRadius: 3.3,
    initialAngle: 3.6,
    visualOrbitSpeed: 0.56,
    rank: 4,
  },
  {
    id: 'umbriel',
    name: 'Umbriel',
    parentPlanet: 'uranus',
    diameterKm: 1169.4,
    semiMajorAxisKm: 266_300,
    orbitalPeriodDays: 4.144,
    inclinationDeg: 0.13,
    eccentricity: 0.004,
    colorHex: '#6c7075',
    texturePreset: 'umbriel',
    tagline: 'Mysterious darkened icy moon',
    description:
      'The darkest of Uranus’s major moons, preserving an ancient heavily cratered surface accented by the eerie bright ring of Wunda crater.',
    facts: [
      'Reflects only about half as much light as Ariel.',
      'Named after the dusky spirit in Alexander Pope’s The Rape of the Lock.',
    ],
    visualOrbitRadius: 3.85,
    initialAngle: 5.1,
    visualOrbitSpeed: 0.42,
    rank: 3,
  },
  {
    id: 'titania',
    name: 'Titania',
    parentPlanet: 'uranus',
    diameterKm: 1577.8,
    semiMajorAxisKm: 435_910,
    orbitalPeriodDays: 8.706,
    inclinationDeg: 0.34,
    eccentricity: 0.001,
    colorHex: '#c2bbb5',
    texturePreset: 'titania',
    tagline: 'Largest moon of Uranus',
    description:
      'Uranus’s largest satellite, stitched with towering fault canyons including the 1,500-km Messina Chasmata.',
    facts: [
      '8th largest moon in the entire Solar System.',
      'Equal parts water ice and rocky core material.',
    ],
    visualOrbitRadius: 4.5,
    initialAngle: 1.3,
    visualOrbitSpeed: 0.3,
    rank: 1,
  },
  {
    id: 'oberon',
    name: 'Oberon',
    parentPlanet: 'uranus',
    diameterKm: 1522.8,
    semiMajorAxisKm: 583_520,
    orbitalPeriodDays: 13.463,
    inclinationDeg: 0.06,
    eccentricity: 0.001,
    colorHex: '#9d938f',
    texturePreset: 'oberon',
    tagline: 'Outermost major moon of Uranus',
    description:
      'A heavily cratered, faintly reddish icy world featuring an unnamed mountain soaring ~11 km above its rugged horizon.',
    facts: [
      'Outermost of Uranus’s five major spherical moons.',
      'Many crater floors are flooded with mysterious dark carbonaceous material.',
    ],
    visualOrbitRadius: 5.2,
    initialAngle: 4.2,
    visualOrbitSpeed: 0.22,
    rank: 2,
  },

  // ===================== NEPTUNE (5 hero + 11 minor = 16 confirmed) =====================
  {
    id: 'galatea',
    name: 'Galatea',
    parentPlanet: 'neptune',
    diameterKm: 176,
    semiMajorAxisKm: 61_953,
    orbitalPeriodDays: 0.429,
    inclinationDeg: 0.05,
    eccentricity: 0.0002,
    irregular: true,
    colorHex: '#7d8594',
    texturePreset: 'rocky_dark',
    tagline: 'Inner shepherd of Neptune’s arcs',
    description:
      'A dark, irregular inner satellite that gravitationally sculpts the bright clumps inside Neptune’s Adams ring.',
    facts: [
      'Orbits Neptune closer than the planet’s synchronous orbit, gradually spiraling inward.',
      'Discovered by Voyager 2 during its 1989 flyby.',
    ],
    visualOrbitRadius: 2.25,
    initialAngle: 0.4,
    visualOrbitSpeed: 1.25,
    rank: 5,
  },
  {
    id: 'larissa',
    name: 'Larissa',
    parentPlanet: 'neptune',
    diameterKm: 194,
    semiMajorAxisKm: 73_548,
    orbitalPeriodDays: 0.555,
    inclinationDeg: 0.25,
    eccentricity: 0.001,
    irregular: true,
    colorHex: '#8a8f98',
    texturePreset: 'rocky_dark',
    tagline: 'Heavily cratered inner satellite',
    description:
      'An irregular dark moon orbiting inside Neptune’s synchronous radius, closely matching the density of outer icy debris.',
    facts: [
      'Only about 194 km wide and noticeably non-spherical.',
      'Named after a nymph from Greek mythology.',
    ],
    visualOrbitRadius: 2.65,
    initialAngle: 2.4,
    visualOrbitSpeed: 0.96,
    rank: 4,
  },
  {
    id: 'proteus',
    name: 'Proteus',
    parentPlanet: 'neptune',
    diameterKm: 420,
    semiMajorAxisKm: 117_647,
    orbitalPeriodDays: 1.122,
    inclinationDeg: 0.07,
    eccentricity: 0.0005,
    irregular: true,
    colorHex: '#6f747d',
    texturePreset: 'icy_cratered',
    tagline: 'Largest irregular boxy moon',
    description:
      'Neptune’s second-largest moon — as big as a moon can get before gravity pulls it into a round sphere — covered in dark soot and huge craters.',
    facts: [
      'Reflects only ~10% of sunlight, nearly as dark as asphalt.',
      'Missed by Earth telescopes until Voyager 2 because of Neptune’s glare.',
    ],
    visualOrbitRadius: 3.18,
    initialAngle: 4.5,
    visualOrbitSpeed: 0.68,
    rank: 2,
  },
  {
    id: 'triton',
    name: 'Triton',
    parentPlanet: 'neptune',
    diameterKm: 2706.8,
    semiMajorAxisKm: 354_759,
    orbitalPeriodDays: -5.877,
    inclinationDeg: 156.8,
    eccentricity: 0.00002,
    colorHex: '#d9c6c0',
    atmosphereColor: '#a6c6e8',
    texturePreset: 'triton',
    tagline: 'Retrograde nitrogen-geyser ice world',
    description:
      'A captured Kuiper Belt dwarf planet orbiting Neptune backward, painted in pinkish cantaloupe nitrogen ice and erupting dark cryovolcanic plumes.',
    facts: [
      'Only large moon in the Solar System with a retrograde (backward) orbit.',
      'Surface temperature drops to -235 °C (38 K) — colder than Pluto.',
      'Slowly spiraling inward and will be torn into a dazzling ring in ~3.6 billion years.',
    ],
    visualOrbitRadius: 4.02,
    initialAngle: 1.5,
    visualOrbitSpeed: -0.44,
    rank: 1,
  },
  {
    id: 'nereid',
    name: 'Nereid',
    parentPlanet: 'neptune',
    diameterKm: 340,
    semiMajorAxisKm: 5_513_818,
    orbitalPeriodDays: 360.14,
    inclinationDeg: 7.23,
    eccentricity: 0.751,
    irregular: true,
    colorHex: '#a3a8b0',
    texturePreset: 'icy_cratered',
    tagline: 'Extreme eccentric distant moon',
    description:
      'Neptune’s third-largest moon travels along one of the most elongated orbits of any known moon, swinging between 1.4 million and 9.6 million km from Neptune.',
    facts: [
      'Eccentricity of 0.75 makes its orbit look more like a comet than a typical moon.',
      'Takes nearly a full Earth year (360 days) to orbit Neptune once.',
    ],
    visualOrbitRadius: 5.05,
    initialAngle: 3.8,
    visualOrbitSpeed: 0.19,
    rank: 3,
  },
];

export const MOON_MAP: Record<string, MoonData> = HERO_MOONS.reduce(
  (acc, moon) => {
    acc[moon.id] = moon;
    return acc;
  },
  {} as Record<string, MoonData>
);

export const MOONS_BY_PLANET: Record<PlanetId, MoonData[]> = {
  mercury: [],
  venus: [],
  earth: HERO_MOONS.filter((m) => m.parentPlanet === 'earth'),
  mars: HERO_MOONS.filter((m) => m.parentPlanet === 'mars'),
  jupiter: HERO_MOONS.filter((m) => m.parentPlanet === 'jupiter'),
  saturn: HERO_MOONS.filter((m) => m.parentPlanet === 'saturn'),
  uranus: HERO_MOONS.filter((m) => m.parentPlanet === 'uranus'),
  neptune: HERO_MOONS.filter((m) => m.parentPlanet === 'neptune'),
};

/**
 * Number of additional confirmed minor/irregular moons rendered via GPU InstancedMesh
 * so that every planet displays its EXACT total IAU-confirmed moon count (288 total!).
 */
export const MINOR_MOON_COUNTS: Record<PlanetId, number> = {
  mercury: 0,
  venus: 0,
  earth: 0,
  mars: 0,
  jupiter: Math.max(0, PLANET_MAP.jupiter.knownMoons - MOONS_BY_PLANET.jupiter.length), // 87
  saturn: Math.max(0, PLANET_MAP.saturn.knownMoons - MOONS_BY_PLANET.saturn.length), // 136
  uranus: Math.max(0, PLANET_MAP.uranus.knownMoons - MOONS_BY_PLANET.uranus.length), // 22
  neptune: Math.max(0, PLANET_MAP.neptune.knownMoons - MOONS_BY_PLANET.neptune.length), // 11
};

export const TOTAL_CONFIRMED_MOONS = Object.values(PLANET_MAP).reduce(
  (sum, p) => sum + p.knownMoons,
  0
);
