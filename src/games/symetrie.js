// Salle 3 — Soleil levant : changer un rayon change aussi son reflet (symétrie Art déco)
import { cycle } from '../toys.js';
import { ENCRE } from '../draw.js';

export const RAYONS = 9;
export const COULEURS = ['#111111', '#C8A24B', '#F1E6CC', '#1F3A3A'];
const O = { x: 0.5, y: 0.86 };
const R = 0.8;
const R0 = 0.14;
const OR = '#C8A24B';

// Rayon sous le point (x, y), ou −1 hors de l'éventail
export function rayAt(x, y, n = RAYONS) {
  const dx = x - O.x;
  const dy = O.y - y;
  const r = Math.hypot(dx, dy);
  if (dy < 0 || r > R || r < R0) return -1;
  return Math.min(n - 1, Math.floor(((Math.PI - Math.atan2(dy, dx)) / Math.PI) * n));
}

export const mirror = (i, n = RAYONS) => n - 1 - i;

export default {
  validate: () => [],
  model() {
    const etat = Array.from({ length: RAYONS }, (_, i) => (i % 2 ? 1 : 0));
    return {
      etat,
      click(x, y) {
        const i = rayAt(x, y);
        if (i < 0) return false;
        const c = cycle(etat[i], COULEURS.length);
        etat[i] = c;
        etat[mirror(i)] = c;
        return true;
      },
    };
  },
  draw(g, s, m) {
    g.fillStyle = '#F1E6CC';
    g.fillRect(0, 0, s, s);
    const ox = O.x * s;
    const oy = O.y * s;
    for (let i = 0; i < RAYONS; i++) {
      const a0 = Math.PI - (i * Math.PI) / RAYONS;
      const a1 = Math.PI - ((i + 1) * Math.PI) / RAYONS;
      g.beginPath();
      g.moveTo(ox, oy);
      g.arc(ox, oy, R * s, -a0, -a1); // canvas : y vers le bas, angles inversés
      g.closePath();
      g.fillStyle = COULEURS[m.etat[i]];
      g.fill();
      g.strokeStyle = OR;
      g.lineWidth = 4;
      g.stroke();
    }
    g.fillStyle = OR;
    g.beginPath();
    g.arc(ox, oy, R0 * s, Math.PI, 0);
    g.fill();
    // gradins
    g.fillStyle = ENCRE;
    for (let k = 0; k < 4; k++) {
      const w = s * (0.42 + k * 0.16);
      g.fillRect((s - w) / 2, oy + k * s * 0.035, w, s * 0.035 + 1);
    }
    // axe de symétrie
    g.strokeStyle = OR;
    g.lineWidth = 3;
    g.setLineDash([12, 10]);
    g.beginPath();
    g.moveTo(ox, oy - R * s - 10);
    g.lineTo(ox, oy);
    g.stroke();
    g.setLineDash([]);
  },
};
