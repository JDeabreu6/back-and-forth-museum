import { CONFIG } from './config.js';

const TAU = Math.PI * 2;

export function normalizeAngle(a) {
  return ((a % TAU) + TAU) % TAU;
}

export function sectorCenter(k) {
  return normalizeAngle(CONFIG.hallAngle + k * CONFIG.sectorAngle);
}

export function sectorBounds(k) {
  const c = sectorCenter(k);
  return [c - CONFIG.sectorAngle / 2, c + CONFIG.sectorAngle / 2];
}

export function polarToWorld(r, a) {
  return { x: r * Math.sin(a), z: -r * Math.cos(a) };
}

export function worldToPolar(x, z) {
  return { r: Math.hypot(x, z), a: normalizeAngle(Math.atan2(x, -z)) };
}

export function sectorAt(x, z) {
  const { a } = worldToPolar(x, z);
  const rel = normalizeAngle(a - (CONFIG.hallAngle - CONFIG.sectorAngle / 2));
  return Math.floor(rel / CONFIG.sectorAngle) % CONFIG.sectorCount;
}

// Angles de plan (sens horaire depuis le nord) → paramètres de CylinderGeometry
export function cylinderTheta(a0, a1) {
  return { thetaStart: Math.PI - a1, thetaLength: a1 - a0 };
}

// Angles de plan → paramètres de RingGeometry (couchée avec rotateX(−π/2))
export function ringTheta(a0, a1) {
  return { thetaStart: Math.PI / 2 - a1, thetaLength: a1 - a0 };
}

// Position de départ et orientation (lacet) au milieu du couloir d'un secteur, face au sens horaire
export function sectorPose(k) {
  const a = sectorCenter(k);
  const mid = (CONFIG.innerRadius + CONFIG.outerRadius) / 2;
  const { x, z } = polarToWorld(mid, a);
  return { x, z, yaw: Math.atan2(-Math.cos(a), -Math.sin(a)) };
}
