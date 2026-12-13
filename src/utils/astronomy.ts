/**
 * Astronomical constants, Keplerian orbital position estimation,
 * and Distance / Light-Year calculations for SOLARIS.
 */

export const LIGHT_YEAR_KM = 9_460_730_472_580.8;
export const AU_KM = 149_597_870.7;
export const SPEED_OF_LIGHT_KM_S = 299_792.458;

export interface OrbitalElementsJ2000 {
  /** Semi-major axis in AU */
  semiMajorAxisAU: number;
  /** Orbital eccentricity */
  eccentricity: number;
  /** Orbital inclination to ecliptic (deg) */
  inclinationDeg: number;
  /** Longitude of ascending node (deg) */
  lonAscendingNodeDeg: number;
  /** Longitude of perihelion (deg) */
  lonPerihelionDeg: number;
  /** Mean longitude at J2000.0 (deg) */
  meanLonJ2000Deg: number;
  /** Mean motion (deg / Julian day) */
  meanMotionDegPerDay: number;
}

export interface HeliocentricPosition {
  xAU: number;
  yAU: number;
  zAU: number;
  distanceFromSunAU: number;
  eclipticLongitudeDeg: number;
}

export interface DistanceBreakdown {
  dateISO: string;
  planetName: string;
  /** Instantaneous distance from Sun (km) */
  sunDistanceKm: number;
  /** Instantaneous distance from Sun (AU) */
  sunDistanceAU: number;
  /** Instantaneous distance from Sun (light-years) */
  sunDistanceLightYears: number;
  /** Instantaneous light travel time from Sun (seconds) */
  sunLightTimeSeconds: number;
  /** Average semi-major axis distance from Sun (km) */
  averageSunDistanceKm: number;
  /** Average semi-major axis distance from Sun (AU) */
  averageSunDistanceAU: number;
  /** Instantaneous estimated distance from Earth (km) */
  earthDistanceKm: number;
  /** Instantaneous estimated distance from Earth (AU) */
  earthDistanceAU: number;
  /** Instantaneous estimated distance from Earth (light-years) */
  earthDistanceLightYears: number;
  /** Instantaneous light travel time from Earth (seconds) */
  earthLightTimeSeconds: number;
  /** Theoretical minimum (closest approach) Earth distance (km) */
  minEarthDistanceKm: number;
  /** Theoretical maximum (conjunction) Earth distance (km) */
  maxEarthDistanceKm: number;
}

const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;

/**
 * Days elapsed since J2000.0 (2000-01-01T12:00:00Z).
 */
export function daysSinceJ2000(date: Date): number {
  const j2000Ms = Date.UTC(2000, 0, 1, 12, 0, 0);
  return (date.getTime() - j2000Ms) / 86_400_000;
}

function normalizeDeg(deg: number): number {
  const wrapped = deg % 360;
  return wrapped < 0 ? wrapped + 360 : wrapped;
}

/**
 * Solves Kepler's equation M = E - e * sin(E) via Newton-Raphson.
 */
function solveEccentricAnomaly(meanAnomalyRad: number, eccentricity: number): number {
  let E = meanAnomalyRad;
  for (let i = 0; i < 8; i++) {
    const f = E - eccentricity * Math.sin(E) - meanAnomalyRad;
    const fPrime = 1 - eccentricity * Math.cos(E);
    E -= f / fPrime;
  }
  return E;
}

/**
 * Computes approximate 3D heliocentric ecliptic coordinates (AU) using
 * JPL J2000 mean Keplerian orbital elements.
 * Suitable for educational visualization and distance approximation (~1-2% accuracy).
 */
export function computeHeliocentricPosition(
  elements: OrbitalElementsJ2000,
  date: Date
): HeliocentricPosition {
  const d = daysSinceJ2000(date);
  const L = normalizeDeg(elements.meanLonJ2000Deg + elements.meanMotionDegPerDay * d);
  const Mdeg = normalizeDeg(L - elements.lonPerihelionDeg);
  const Mrad = Mdeg * DEG2RAD;

  const E = solveEccentricAnomaly(Mrad, elements.eccentricity);
  const a = elements.semiMajorAxisAU;
  const e = elements.eccentricity;

  // Orbital plane coordinates
  const xOrb = a * (Math.cos(E) - e);
  const yOrb = a * Math.sqrt(1 - e * e) * Math.sin(E);
  const r = Math.hypot(xOrb, yOrb);
  const trueAnomaly = Math.atan2(yOrb, xOrb);

  const omegaBar = elements.lonPerihelionDeg * DEG2RAD;
  const omegaNode = elements.lonAscendingNodeDeg * DEG2RAD;
  const inc = elements.inclinationDeg * DEG2RAD;
  const argPeri = omegaBar - omegaNode;
  const u = trueAnomaly + argPeri;

  const cosO = Math.cos(omegaNode);
  const sinO = Math.sin(omegaNode);
  const cosU = Math.cos(u);
  const sinU = Math.sin(u);
  const cosI = Math.cos(inc);
  const sinI = Math.sin(inc);

  const xAU = r * (cosO * cosU - sinO * sinU * cosI);
  const yAU = r * (sinO * cosU + cosO * sinU * cosI);
  const zAU = r * (sinU * sinI);

  const eclipticLongitudeDeg = normalizeDeg(Math.atan2(yAU, xAU) * RAD2DEG);

  return {
    xAU,
    yAU,
    zAU,
    distanceFromSunAU: r,
    eclipticLongitudeDeg,
  };
}

export function kmToLightYears(km: number): number {
  return km / LIGHT_YEAR_KM;
}

export function kmToAU(km: number): number {
  return km / AU_KM;
}

export function kmToLightSeconds(km: number): number {
  return km / SPEED_OF_LIGHT_KM_S;
}

export function formatLightTravelTime(seconds: number): string {
  if (seconds < 60) {
    return `${seconds.toFixed(1)} sec`;
  }
  const minutes = seconds / 60;
  if (minutes < 60) {
    const mins = Math.floor(minutes);
    const secs = Math.round(seconds % 60);
    return `${mins}m ${secs}s`;
  }
  const hours = Math.floor(minutes / 60);
  const remMins = Math.round(minutes % 60);
  return `${hours}h ${remMins}m`;
}

export function formatLightYears(ly: number): string {
  if (ly === 0) return '0 ly';
  if (ly < 0.00001) {
    return `${ly.toExponential(3)} ly`;
  }
  return `${ly.toFixed(7)} ly`;
}

export function formatKilometers(km: number): string {
  if (km >= 1_000_000_000) {
    return `${(km / 1_000_000_000).toFixed(3)} B km`;
  }
  if (km >= 1_000_000) {
    return `${(km / 1_000_000).toFixed(2)} M km`;
  }
  return `${Math.round(km).toLocaleString('en-US')} km`;
}

export function computePlanetDistanceBreakdown(
  planetName: string,
  planetElements: OrbitalElementsJ2000,
  earthElements: OrbitalElementsJ2000,
  date: Date
): DistanceBreakdown {
  const planetPos = computeHeliocentricPosition(planetElements, date);
  const earthPos = computeHeliocentricPosition(earthElements, date);

  const sunDistanceAU = planetPos.distanceFromSunAU;
  const sunDistanceKm = sunDistanceAU * AU_KM;

  const dx = planetPos.xAU - earthPos.xAU;
  const dy = planetPos.yAU - earthPos.yAU;
  const dz = planetPos.zAU - earthPos.zAU;
  const earthDistanceAU = Math.hypot(dx, dy, dz);
  const earthDistanceKm = earthDistanceAU * AU_KM;

  const averageSunDistanceAU = planetElements.semiMajorAxisAU;
  const averageSunDistanceKm = averageSunDistanceAU * AU_KM;

  const minEarthAU = Math.abs(planetElements.semiMajorAxisAU - earthElements.semiMajorAxisAU);
  const maxEarthAU = planetElements.semiMajorAxisAU + earthElements.semiMajorAxisAU;

  return {
    dateISO: date.toISOString().slice(0, 10),
    planetName,
    sunDistanceKm,
    sunDistanceAU,
    sunDistanceLightYears: kmToLightYears(sunDistanceKm),
    sunLightTimeSeconds: kmToLightSeconds(sunDistanceKm),
    averageSunDistanceKm,
    averageSunDistanceAU,
    earthDistanceKm,
    earthDistanceAU,
    earthDistanceLightYears: kmToLightYears(earthDistanceKm),
    earthLightTimeSeconds: kmToLightSeconds(earthDistanceKm),
    minEarthDistanceKm: minEarthAU * AU_KM,
    maxEarthDistanceKm: maxEarthAU * AU_KM,
  };
}
