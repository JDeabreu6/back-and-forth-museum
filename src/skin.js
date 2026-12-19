// Mode immersif : un motif habille les murs, le sol et le plafond d'un secteur
import * as THREE from 'three';
import { CONFIG } from './config.js';
import { sectorBounds } from './geometry.js';
import { flatRing } from './ring.js';
import { NEOPLASTIQUE } from './toys.js';
import { neoplastiqueCanvas, memphisCanvas, makeTexture } from './canvas.js';

const MOTIFS = {
  neoplastique: () => neoplastiqueCanvas(NEOPLASTIQUE.cases, NEOPLASTIQUE.couleurs, undefined, 1024, 22),
  memphis: () => memphisCanvas(1024),
};

export function applySkin(ring, room, group) {
  const parts = ring.userData.sectors[room.sector];
  const base = makeTexture(MOTIFS[room.immersif.motif]());
  base.wrapS = THREE.RepeatWrapping;
  base.wrapT = THREE.RepeatWrapping;
  const module = room.immersif.module ?? 3; // côté du motif, en mètres
  const dress = (mesh, rx, ry) => {
    const t = base.clone();
    t.repeat.set(rx, ry);
    t.needsUpdate = true;
    mesh.material = new THREE.MeshStandardMaterial({ map: t, roughness: 0.95, metalness: 0, side: mesh.material.side });
  };
  for (const wall of parts.walls) dress(wall, wall.userData.size.length / module, wall.userData.size.height / module);
  // les UV de RingGeometry couvrent un carré de 2 × rayon extérieur
  const plane = (2 * CONFIG.outerRadius) / module;
  dress(parts.floor, plane, plane);
  const [a0, a1] = sectorBounds(room.sector);
  const ceiling = flatRing(CONFIG.innerRadius, CONFIG.outerRadius, a0, a1, CONFIG.wallHeight - 0.01,
    new THREE.MeshStandardMaterial({ side: THREE.BackSide }));
  dress(ceiling, plane, plane);
  group.add(ceiling);
}
