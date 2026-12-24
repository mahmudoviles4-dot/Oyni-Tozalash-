import * as THREE from 'three';
import { SECTORS } from './catalog';
import { SectorDef } from './types';

export const WORLD_PLAYABLE_RADIUS = 235;
export const TERRAIN_SIZE = 540;
export const BASE_POS = new THREE.Vector3(0, 0, 0);
export const REFINERY_TERMINAL_POS = new THREE.Vector3(14, 0, 12);

export interface CraterDef {
  x: number;
  z: number;
  radius: number;
  depth: number;
  rimHeight: number;
  isMainMissionCrater?: boolean;
}

export const CRATERS: CraterDef[] = [
  // Apollo Great Crater (Mission target)
  { x: 96, z: -58, radius: 34, depth: 6.2, rimHeight: 2.8, isMainMissionCrater: true },
  // Mare Imbrium Basin Crater
  { x: -108, z: -76, radius: 38, depth: 7.0, rimHeight: 3.1 },
  // Shackleton Deep Crater
  { x: 4, z: -152, radius: 44, depth: 9.2, rimHeight: 3.8 },
  // Smaller scenic craters
  { x: -58, z: 42, radius: 18, depth: 3.2, rimHeight: 1.4 },
  { x: 64, z: 54, radius: 22, depth: 3.8, rimHeight: 1.7 },
  { x: -135, z: 32, radius: 26, depth: 4.5, rimHeight: 2.0 },
  { x: 145, z: 25, radius: 24, depth: 4.1, rimHeight: 1.9 },
  { x: -45, z: -115, radius: 16, depth: 2.8, rimHeight: 1.2 },
  { x: 48, z: -110, radius: 19, depth: 3.4, rimHeight: 1.5 },
  { x: 12, z: 86, radius: 21, depth: 3.6, rimHeight: 1.5 },
];

function hash2D(x: number, z: number): number {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

function valueNoise(x: number, z: number): number {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);

  const a = hash2D(ix, iz);
  const b = hash2D(ix + 1, iz);
  const c = hash2D(ix, iz + 1);
  const d = hash2D(ix + 1, iz + 1);

  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}

export function fbm(x: number, z: number, octaves = 4): number {
  let value = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < octaves; i++) {
    value += amp * (valueNoise(x * freq, z * freq) * 2 - 1);
    freq *= 2.04;
    amp *= 0.5;
  }
  return value;
}

/**
 * Computes exact Moon terrain elevation at world (x, z).
 * Keeps the central NASA Lunar Base pad flat for clean placement.
 */
export function groundHeightAt(x: number, z: number): number {
  const distFromCenter = Math.hypot(x, z);

  // Smooth rolling lunar hills
  let h =
    fbm(x * 0.011, z * 0.011, 4) * 5.2 +
    fbm(x * 0.036 + 13.7, z * 0.036 - 8.2, 3) * 1.15;

  // Flatten NASA Base landing zone (r < 34m)
  const baseBlend = THREE.MathUtils.smoothstep(distFromCenter, 22, 42);
  h *= baseBlend;

  // Carve multi-ring craters with raised rims
  for (let i = 0; i < CRATERS.length; i++) {
    const c = CRATERS[i];
    const d = Math.hypot(x - c.x, z - c.z);
    const t = d / c.radius;
    if (t < 1.65) {
      if (t < 1.0) {
        // Parabolic bowl with slightly flat bottom
        const bowl = Math.pow(t, 2.2) - 1.0;
        h += bowl * c.depth;
      }
      // Raised crater rim peaking around t = 1.02
      const rim = Math.exp(-Math.pow((t - 1.03) / 0.18, 2));
      h += rim * c.rimHeight;
    }
  }

  // Lunar Mountain Ring around outer boundary (r > 205)
  if (distFromCenter > 195) {
    const ridgeT = THREE.MathUtils.smoothstep(distFromCenter, 195, 290);
    const ridgeNoise = 0.65 + 0.55 * Math.abs(fbm(x * 0.018, z * 0.018, 3));
    h += ridgeT * 34 * ridgeNoise;
  }

  return h;
}

const _nTmp = new THREE.Vector3();
export function groundNormalAt(x: number, z: number, target = new THREE.Vector3()): THREE.Vector3 {
  const eps = 0.6;
  const hL = groundHeightAt(x - eps, z);
  const hR = groundHeightAt(x + eps, z);
  const hD = groundHeightAt(x, z - eps);
  const hU = groundHeightAt(x, z + eps);
  _nTmp.set(hL - hR, 2 * eps, hD - hU).normalize();
  return target.copy(_nTmp);
}

export function getSectorAt(x: number, z: number): SectorDef {
  let best = SECTORS[0];
  let bestScore = Infinity;
  for (let i = 1; i < SECTORS.length; i++) {
    const s = SECTORS[i];
    const d = Math.hypot(x - s.centerX, z - s.centerZ);
    if (d <= s.radius && d < bestScore) {
      best = s;
      bestScore = d;
    }
  }
  return best;
}
