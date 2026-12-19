// Salle 4 — Cadavre exquis : tête, corps et jambes dessinés « sans voir » les autres
import { ENCRE, PAPIER, PIERRE, MONO } from '../draw.js';
import { cycler, bandes } from './cells.js';

export const MORCEAUX = [
  ['Visage', 'Poisson', 'Ampoule', 'Horloge'],
  ['Veste', 'Cage', 'Commode', 'Nuage'],
  ['Jambes', 'Racines', 'Pieds de table', 'Queue de sirène'],
];
const NOMS_BANDES = ['TÊTE', 'CORPS', 'JAMBES'];
const CASES = bandes([0.3, 0.4, 0.3]);
const BLEU = '#6C8CA8';
const JAUNE = '#F2C230';
const ROSE = '#F28FB3';
const GRIS = '#D8D5CE';

function trace(g, couleur) {
  g.fillStyle = couleur;
  g.fill();
  g.strokeStyle = ENCRE;
  g.lineWidth = 5;
  g.stroke();
}

const TETES = [
  (g, u, h) => { // visage
    g.beginPath(); g.ellipse(0, h * 0.5, u * 0.3, h * 0.38, 0, 0, Math.PI * 2); trace(g, ROSE);
    g.fillStyle = ENCRE;
    g.beginPath(); g.arc(-u * 0.1, h * 0.42, 7, 0, Math.PI * 2); g.arc(u * 0.1, h * 0.42, 7, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(0, h * 0.58, u * 0.1, 0.2, Math.PI - 0.2); g.stroke();
  },
  (g, u, h) => { // poisson
    g.beginPath(); g.ellipse(-u * 0.05, h * 0.5, u * 0.36, h * 0.26, 0, 0, Math.PI * 2); trace(g, BLEU);
    g.beginPath(); g.moveTo(u * 0.28, h * 0.5); g.lineTo(u * 0.48, h * 0.28); g.lineTo(u * 0.48, h * 0.72); g.closePath(); trace(g, BLEU);
    g.fillStyle = ENCRE; g.beginPath(); g.arc(-u * 0.25, h * 0.45, 7, 0, Math.PI * 2); g.fill();
  },
  (g, u, h) => { // ampoule
    g.beginPath(); g.arc(0, h * 0.42, h * 0.3, 0, Math.PI * 2); trace(g, JAUNE);
    g.beginPath(); g.rect(-u * 0.1, h * 0.7, u * 0.2, h * 0.28); trace(g, GRIS);
    for (let k = 1; k < 4; k++) { g.beginPath(); g.moveTo(-u * 0.1, h * (0.7 + k * 0.07)); g.lineTo(u * 0.1, h * (0.7 + k * 0.07)); g.stroke(); }
  },
  (g, u, h) => { // horloge
    g.beginPath(); g.arc(0, h * 0.5, h * 0.4, 0, Math.PI * 2); trace(g, '#FFFFFF');
    for (let k = 0; k < 12; k++) {
      const a = (k * Math.PI) / 6;
      g.beginPath(); g.moveTo(Math.cos(a) * h * 0.32, h * 0.5 + Math.sin(a) * h * 0.32);
      g.lineTo(Math.cos(a) * h * 0.38, h * 0.5 + Math.sin(a) * h * 0.38); g.stroke();
    }
    g.beginPath(); g.moveTo(0, h * 0.5); g.lineTo(0, h * 0.24); g.moveTo(0, h * 0.5); g.lineTo(h * 0.18, h * 0.58); g.stroke();
  },
];

const CORPS = [
  (g, u, h) => { // veste
    g.beginPath(); g.moveTo(-u * 0.45, h * 0.05); g.lineTo(u * 0.45, h * 0.05); g.lineTo(u * 0.3, h * 0.98); g.lineTo(-u * 0.3, h * 0.98); g.closePath(); trace(g, BLEU);
    g.beginPath(); g.moveTo(-u * 0.15, h * 0.05); g.lineTo(0, h * 0.4); g.lineTo(u * 0.15, h * 0.05); g.stroke();
    g.fillStyle = ENCRE;
    for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(0, h * (0.52 + k * 0.14), 7, 0, Math.PI * 2); g.fill(); }
  },
  (g, u, h) => { // cage
    g.beginPath(); g.moveTo(-u * 0.35, h * 0.98); g.lineTo(-u * 0.35, h * 0.35); g.arc(0, h * 0.35, u * 0.35, Math.PI, 0); g.lineTo(u * 0.35, h * 0.98); g.closePath(); trace(g, '#FFFFFF');
    for (let k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(k * u * 0.12, h * 0.08 + Math.abs(k) * h * 0.05); g.lineTo(k * u * 0.12, h * 0.98); g.stroke(); }
    g.beginPath(); g.arc(0, h * 0.6, u * 0.09, 0, Math.PI * 2); trace(g, JAUNE);
  },
  (g, u, h) => { // commode
    g.beginPath(); g.rect(-u * 0.4, h * 0.05, u * 0.8, h * 0.93); trace(g, '#B5651D');
    for (let k = 0; k < 3; k++) {
      g.beginPath(); g.rect(-u * 0.34, h * (0.1 + k * 0.29), u * 0.68, h * 0.24); trace(g, '#D9A066');
      g.fillStyle = ENCRE; g.beginPath(); g.arc(0, h * (0.22 + k * 0.29), 8, 0, Math.PI * 2); g.fill();
    }
  },
  (g, u, h) => { // nuage
    g.beginPath();
    for (const [x, y, r] of [[-0.22, 0.55, 0.2], [0, 0.4, 0.26], [0.24, 0.55, 0.2], [0, 0.7, 0.24]]) {
      g.moveTo(u * x + u * r, h * y);
      g.arc(u * x, h * y, u * r, 0, Math.PI * 2);
    }
    trace(g, '#FFFFFF');
  },
];

const JAMBES = [
  (g, u, h) => { // jambes
    for (const s of [-1, 1]) {
      g.beginPath(); g.rect(s * u * 0.13 - u * 0.07, 0, u * 0.14, h * 0.78); trace(g, ROSE);
      g.beginPath(); g.ellipse(s * u * 0.16, h * 0.85, u * 0.12, h * 0.07, 0, 0, Math.PI * 2); trace(g, ENCRE);
    }
  },
  (g, u, h) => { // racines
    g.strokeStyle = '#6B4F2A'; g.lineWidth = 9; g.lineCap = 'round';
    for (const [x1, x2] of [[-0.05, -0.35], [0, -0.1], [0.05, 0.2], [0.02, 0.4]]) {
      g.beginPath(); g.moveTo(u * x1, 0); g.bezierCurveTo(u * x1, h * 0.4, u * x2, h * 0.5, u * x2, h * 0.95); g.stroke();
    }
  },
  (g, u, h) => { // pieds de table
    for (const s of [-1, 1]) {
      g.beginPath(); g.rect(s * u * 0.2 - u * 0.04, 0, u * 0.08, h * 0.9); trace(g, '#B5651D');
      g.beginPath(); g.arc(s * u * 0.2, h * 0.35, u * 0.07, 0, Math.PI * 2); trace(g, '#D9A066');
    }
  },
  (g, u, h) => { // queue de sirène
    g.beginPath(); g.moveTo(-u * 0.2, 0); g.lineTo(u * 0.2, 0);
    g.bezierCurveTo(u * 0.2, h * 0.4, 0, h * 0.6, u * 0.05, h * 0.75);
    g.lineTo(u * 0.3, h * 0.95); g.lineTo(-u * 0.25, h * 0.92); g.lineTo(-u * 0.02, h * 0.75);
    g.bezierCurveTo(-u * 0.15, h * 0.55, -u * 0.2, h * 0.3, -u * 0.2, 0); g.closePath(); trace(g, '#3DB8A9');
  },
];

const DESSINS = [TETES, CORPS, JAMBES];

export default {
  validate: () => [],
  model() {
    const m = cycler(CASES, [0, 0, 0], 4);
    m.noms = () => m.etat.map((e, i) => MORCEAUX[i][e]);
    return m;
  },
  draw(g, s, m) {
    g.fillStyle = PAPIER;
    g.fillRect(0, 0, s, s);
    const u = s * 0.42;
    CASES.forEach((k, i) => {
      const y0 = k.y * s;
      const h = k.h * s;
      g.save();
      g.translate(s * 0.4, y0);
      g.lineJoin = 'round';
      DESSINS[i][m.etat[i]](g, u, h);
      g.restore();
      g.fillStyle = PIERRE;
      g.font = `400 20px ${MONO}`;
      g.textAlign = 'left';
      g.textBaseline = 'middle';
      g.fillText(NOMS_BANDES[i], s * 0.72, y0 + h / 2 - 14);
      g.fillStyle = ENCRE;
      g.fillText(MORCEAUX[i][m.etat[i]].toUpperCase(), s * 0.72, y0 + h / 2 + 14);
    });
    // plis du papier
    g.strokeStyle = PIERRE;
    g.lineWidth = 2;
    g.setLineDash([16, 12]);
    for (const k of CASES.slice(1)) {
      g.beginPath();
      g.moveTo(0, k.y * s);
      g.lineTo(s, k.y * s);
      g.stroke();
    }
    g.setLineDash([]);
  },
};
