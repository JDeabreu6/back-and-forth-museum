import { CONFIG } from './config.js';
import { worldToPolar, sectorCenter } from './geometry.js';

const {
  innerRadius: RI, outerRadius: RO, rotundaRadius: RR, playerRadius: PR,
  doorWidth: DW, wallThickness: WT, sectorCount: N, sectorAngle: SA, passageSectors, closedDoors,
} = CONFIG;
const MID = (RI + RO) / 2;
const groupes = new Map(); // groupe → obstacles ('salles' : socles des objets ; 'boutique' : mobilier de la rotonde)
let obstacles = [];

// Obstacles circulaires { x, z, r } ; chaque groupe remplace sa propre liste
export function setObstacles(list, groupe = 'salles') {
  groupes.set(groupe, list.slice());
  obstacles = [...groupes.values()].flat();
}

function hitsObstacle(x, z) {
  return obstacles.some((o) => Math.hypot(x - o.x, z - o.z) < o.r + PR);
}

// Coordonnées d'un point dans le repère d'une demi-droite partant du centre à l'angle de plan donné
function frame(x, z, angle) {
  return {
    along: x * Math.sin(angle) - z * Math.cos(angle),
    lateral: x * Math.cos(angle) + z * Math.sin(angle),
  };
}

function inPassage(x, z) {
  return passageSectors.some((k) => {
    const { along, lateral } = frame(x, z, sectorCenter(k));
    return along >= RR - PR - 0.05 && along <= RI + 2 * PR && Math.abs(lateral) <= DW / 2 - PR;
  });
}

function hitsRadialWall(x, z) {
  for (let k = 0; k < N; k++) {
    const { along, lateral } = frame(x, z, sectorCenter(k) + SA / 2);
    const porte = !closedDoors.includes(k) && Math.abs(along - MID) <= DW / 2 - PR;
    if (along > 0 && Math.abs(lateral) < WT / 2 + PR && !porte) return true;
  }
  return false;
}

export function isWalkable(x, z) {
  if (hitsObstacle(x, z)) return false;
  const { r } = worldToPolar(x, z);
  if (r <= RR - PR) return true;
  if (inPassage(x, z)) return true;
  if (r < RI + PR || r > RO - PR) return false;
  return !hitsRadialWall(x, z);
}

export function tryMove(x, z, dx, dz) {
  if (isWalkable(x + dx, z + dz)) return { x: x + dx, z: z + dz };
  // glissement : on tourne le déplacement par pas de 15° (atténué par cos), des deux côtés
  for (let deg = 15; deg < 90; deg += 15) {
    const t = (deg * Math.PI) / 180, c = Math.cos(t);
    for (const s of [1, -1]) {
      const sn = s * Math.sin(t);
      const mx = (dx * c - dz * sn) * c, mz = (dx * sn + dz * c) * c;
      if (isWalkable(x + mx, z + mz)) return { x: x + mx, z: z + mz };
    }
  }
  return { x, z };
}
