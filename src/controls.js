import * as THREE from 'three';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';
import { CONFIG } from './config.js';
import { tryMove } from './collision.js';

// event.code désigne la touche physique : sur un clavier AZERTY, Z = KeyW et Q = KeyA
const KEYS = {
  forward: ['KeyW', 'ArrowUp'],
  back: ['KeyS', 'ArrowDown'],
  left: ['KeyA', 'ArrowLeft'],
  right: ['KeyD', 'ArrowRight'],
};

export function createControls(camera, domElement) {
  const controls = new PointerLockControls(camera, domElement);
  // regard vertical limité à ±70° environ
  controls.minPolarAngle = 0.35;
  controls.maxPolarAngle = Math.PI - 0.35;
  const down = new Set();
  addEventListener('keydown', (e) => { if (e.metaKey) { down.clear(); return; } down.add(e.code); });
  addEventListener('keyup', (e) => down.delete(e.code));
  addEventListener('blur', () => down.clear());
  controls.addEventListener('unlock', () => down.clear());
  const held = (names) => names.some((c) => down.has(c));
  const fwd = new THREE.Vector3();

  return {
    // PointerLockControls.lock() ignore la promesse de requestPointerLock ; Chrome la rejette
    // si on re-clique trop vite après Échap. On appelle donc l'API directement en avalant le rejet ;
    // les événements lock/unlock restent gérés par le pointerlockchange de la bibliothèque.
    lock() {
      try {
        return Promise.resolve(domElement.requestPointerLock({ unadjustedMovement: false })).then(() => true, () => false);
      } catch {
        return Promise.resolve(false);
      }
    },
    unlock: () => controls.unlock(),
    on: (type, fn) => controls.addEventListener(type, fn),
    get isLocked() { return controls.isLocked; },
    update(dt) {
      if (!controls.isLocked) return;
      const f = (held(KEYS.forward) ? 1 : 0) - (held(KEYS.back) ? 1 : 0);
      const s = (held(KEYS.right) ? 1 : 0) - (held(KEYS.left) ? 1 : 0);
      if (!f && !s) return;
      camera.getWorldDirection(fwd);
      fwd.y = 0;
      fwd.normalize();
      const dx = fwd.x * f - fwd.z * s;
      const dz = fwd.z * f + fwd.x * s;
      const step = (CONFIG.moveSpeed * dt) / (Math.hypot(dx, dz) || 1);
      const p = tryMove(camera.position.x, camera.position.z, dx * step, dz * step);
      camera.position.x = p.x;
      camera.position.z = p.z;
    },
  };
}
