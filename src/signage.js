// Panneaux au-dessus des portes : le nom de la salle dans laquelle on va entrer (logique pure, sans Three.js)
import { CONFIG } from './config.js';
import { sectorCenter, polarToWorld } from './geometry.js';

export const SIGN = { w: 1.56, h: 0.42, gap: 0.1 }; // taille (m) et écart au-dessus de la porte (40 % plus petit, demande de Jordan, 10 déc.)
// côté salles, le nom « Today » est remplacé par le logo noir (ring.js ; demande de Jordan, 13 déc.)
export const ROTONDE = { surtitre: 'Rotonde', titre: 'Today', soustitre: 'pop-up store', logo: 'today/logo/logo-noir.svg' };

export function roomLabel(room) {
  if (!room || room.sector === 0) return { surtitre: 'Accueil', titre: room?.titre ?? 'Hall', soustitre: '' };
  return { surtitre: `Salle ${room.sector}`, titre: room.titre, soustitre: room.periode ?? '' };
}

// Orientation (lacet) d'un plan Three.js dont la face avant regarde dans la direction (nx, nz)
const yawFacing = (nx, nz) => Math.atan2(nx, nz);

// Liste des panneaux : position du centre (x, y, z), lacet, normale (nx, nz), secteur vu depuis la face, texte
export function doorSigns(rooms, cfg = CONFIG) {
  const { innerRadius: RI, outerRadius: RO, rotundaRadius: RR, wallThickness: WT, doorHeight, sectorAngle, sectorCount } = cfg;
  const byId = (k) => rooms.find((r) => r.sector === k);
  const y = doorHeight + SIGN.gap + SIGN.h / 2;
  const mid = (RI + RO) / 2;
  const off = WT / 2 + 0.006;
  const signs = [];

  // Portes des murs radiaux, entre le secteur k et le secteur k + 1 (sens horaire)
  for (let k = 0; k < sectorCount; k++) {
    if (cfg.closedDoors.includes(k)) continue;
    const next = (k + 1) % sectorCount;
    const A = sectorCenter(k) + sectorAngle / 2;
    const p = polarToWorld(mid, A);
    const t = { x: Math.cos(A), z: Math.sin(A) }; // tangente : vers le secteur suivant
    for (const [side, from, to] of [[1, next, k], [-1, k, next]]) {
      const nx = side * t.x, nz = side * t.z;
      signs.push({ x: p.x + nx * off, y, z: p.z + nz * off, nx, nz, yaw: yawFacing(nx, nz), vu: from, label: roomLabel(byId(to)) });
    }
  }

  // Passages entre la rotonde et les salles : côté rotonde le nom de la salle, côté salle « Today »
  for (const k of cfg.passageSectors) {
    const c = sectorCenter(k);
    const out = { x: Math.sin(c), z: -Math.cos(c) }; // vers l'extérieur
    // le mur de la rotonde est courbe : le panneau, plat, se tient un peu en avant (flèche de l'arc)
    const fleche = (SIGN.w * SIGN.w) / (8 * RR) + 0.01;
    const pr = polarToWorld(RR - fleche, c);
    signs.push({ x: pr.x, y, z: pr.z, nx: -out.x, nz: -out.z, yaw: yawFacing(-out.x, -out.z), vu: -1, label: roomLabel(byId(k)) });
    const pi = polarToWorld(RI + 0.01, c); // mur convexe vu de la salle : les bords du panneau s'en écartent d'eux-mêmes
    signs.push({ x: pi.x, y, z: pi.z, nx: out.x, nz: out.z, yaw: yawFacing(out.x, out.z), vu: k, label: ROTONDE });
  }
  return signs;
}
