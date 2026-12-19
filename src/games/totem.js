// Salle 7 — Empile ton totem : 4 étages, chacun change de forme, de couleur et de motif
import { ENCRE, PAPIER, seeded } from '../draw.js';
import { cycler, bandes } from './cells.js';

export const BLOCS = [
  { forme: 'rect', couleur: '#F28FB3', motif: 'bacterio' },
  { forme: 'capsule', couleur: '#3DB8A9', motif: 'pois' },
  { forme: 'triangle', couleur: '#FFD23F', motif: 'rayures' },
  { forme: 'arche', couleur: '#1F4E9C', motif: 'aucun' },
  { forme: 'boule', couleur: '#E4572E', motif: 'terrazzo' },
  { forme: 'rect', couleur: '#111111', motif: 'zigzag' },
];
const CASES = bandes([0.22, 0.22, 0.22, 0.22]); // le socle occupe les 12 % du bas
const LARGEUR = { rect: 0.5, capsule: 0.36, triangle: 0.56, arche: 0.4, boule: 0.21 };

function chemin(g, forme, x, y, w, h) {
  g.beginPath();
  if (forme === 'rect') g.rect(x, y, w, h);
  else if (forme === 'capsule') g.roundRect(x, y, w, h, Math.min(w, h) / 2);
  else if (forme === 'triangle') { g.moveTo(x + w / 2, y); g.lineTo(x + w, y + h); g.lineTo(x, y + h); g.closePath(); }
  else if (forme === 'arche') { g.moveTo(x, y + h); g.lineTo(x, y + w / 2); g.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0); g.lineTo(x + w, y + h); g.closePath(); }
  else g.arc(x + w / 2, y + h / 2, Math.min(w, h) / 2, 0, Math.PI * 2);
}

function motif(g, nom, x, y, w, h, rnd) {
  if (nom === 'bacterio') {
    g.strokeStyle = ENCRE; g.lineWidth = 4; g.lineCap = 'round';
    for (let k = 0; k < 40; k++) {
      const px = x + rnd() * w; const py = y + rnd() * h; const a = rnd() * Math.PI;
      g.beginPath(); g.moveTo(px, py); g.quadraticCurveTo(px + 10 * Math.cos(a + 1), py + 10 * Math.sin(a + 1), px + 16 * Math.cos(a), py + 16 * Math.sin(a)); g.stroke();
    }
  } else if (nom === 'pois') {
    g.fillStyle = '#FFFFFF';
    for (let py = y + 14; py < y + h; py += 28) for (let px = x + 14; px < x + w; px += 28) { g.beginPath(); g.arc(px, py, 6, 0, Math.PI * 2); g.fill(); }
  } else if (nom === 'rayures') {
    g.strokeStyle = ENCRE; g.lineWidth = 6;
    for (let k = -h; k < w; k += 26) { g.beginPath(); g.moveTo(x + k, y + h); g.lineTo(x + k + h, y); g.stroke(); }
  } else if (nom === 'terrazzo') {
    const c = ['#111111', '#FFFFFF', '#FFD23F', '#3DB8A9'];
    for (let k = 0; k < 60; k++) { g.fillStyle = c[k % 4]; g.beginPath(); g.arc(x + rnd() * w, y + rnd() * h, 3 + rnd() * 6, 0, Math.PI * 2); g.fill(); }
  } else if (nom === 'zigzag') {
    g.strokeStyle = '#FFFFFF'; g.lineWidth = 6; g.beginPath();
    for (let px = x, k = 0; px <= x + w; px += 24, k++) g.lineTo(px, y + h / 2 + (k % 2 ? -14 : 14));
    g.stroke();
  }
}

export default {
  validate: () => [],
  model: () => cycler(CASES, [3, 0, 1, 5], BLOCS.length),
  draw(g, s, m) {
    const rnd = seeded(1981);
    g.fillStyle = PAPIER;
    g.fillRect(0, 0, s, s);
    CASES.forEach((k, i) => {
      const b = BLOCS[m.etat[i]];
      const h = k.h * s - 8;
      const w = b.forme === 'boule' ? h : LARGEUR[b.forme] * s;
      const x = (s - w) / 2;
      const y = k.y * s + 4;
      chemin(g, b.forme, x, y, w, h);
      g.fillStyle = b.couleur;
      g.fill();
      g.save();
      chemin(g, b.forme, x, y, w, h);
      g.clip();
      motif(g, b.motif, x, y, w, h, rnd);
      g.restore();
      chemin(g, b.forme, x, y, w, h);
      g.strokeStyle = ENCRE;
      g.lineWidth = 5;
      g.stroke();
    });
    g.fillStyle = ENCRE; // socle
    g.fillRect(s * 0.2, s * 0.9, s * 0.6, s * 0.06);
  },
};
