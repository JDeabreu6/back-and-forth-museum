// Salle 1 — Tout devient plante : le métal industriel se change en tige, fleur, coup de fouet
import { ENCRE, PAPIER, PIERRE, SANS, MONO } from '../draw.js';
import { cycler } from './cells.js';

export const PARTIES = ['Lampe', 'Grille', 'Rampe', 'Lettrage'];
const CASES = [
  { x: 0, y: 0, w: 0.5, h: 0.5 }, { x: 0.5, y: 0, w: 0.5, h: 0.5 },
  { x: 0, y: 0.5, w: 0.5, h: 0.5 }, { x: 0.5, y: 0.5, w: 0.5, h: 0.5 },
];
const VERT = '#6B7A3A';
const SAUGE = '#8A9A5B';
const OCRE = '#C8A24A';
const MAUVE = '#9B7BA6';

function leaf(g, x, y, len, angle) {
  g.save();
  g.translate(x, y);
  g.rotate(angle);
  g.beginPath();
  g.moveTo(0, 0);
  g.quadraticCurveTo(len * 0.5, -len * 0.35, len, 0);
  g.quadraticCurveTo(len * 0.5, len * 0.35, 0, 0);
  g.fill();
  g.restore();
}

function spiral(g, cx, cy, r, sens) {
  g.beginPath();
  for (let t = 0; t <= Math.PI * 3; t += 0.15) {
    const rr = r * (1 - t / (Math.PI * 3.4));
    g.lineTo(cx + sens * rr * Math.cos(t), cy - rr * Math.sin(t));
  }
  g.stroke();
}

function lampe(g, w, h, veg) {
  g.lineCap = 'round';
  if (!veg) {
    g.fillStyle = PIERRE;
    g.fillRect(w * 0.47, h * 0.28, w * 0.06, h * 0.55);
    g.fillRect(w * 0.36, h * 0.83, w * 0.28, h * 0.04);
    g.fillRect(w * 0.38, h * 0.1, w * 0.24, h * 0.18);
    g.strokeStyle = ENCRE;
    g.lineWidth = 6;
    g.strokeRect(w * 0.38, h * 0.1, w * 0.24, h * 0.18);
    return;
  }
  g.strokeStyle = VERT;
  g.lineWidth = 12;
  g.beginPath();
  g.moveTo(w * 0.5, h * 0.87);
  g.bezierCurveTo(w * 0.42, h * 0.6, w * 0.6, h * 0.35, w * 0.48, h * 0.18);
  g.bezierCurveTo(w * 0.42, h * 0.1, w * 0.7, h * 0.08, w * 0.72, h * 0.28);
  g.stroke();
  g.fillStyle = OCRE;
  g.beginPath();
  g.ellipse(w * 0.72, h * 0.36, w * 0.07, h * 0.1, 0.3, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = SAUGE;
  leaf(g, w * 0.5, h * 0.8, w * 0.16, -0.9);
  leaf(g, w * 0.5, h * 0.72, w * 0.14, Math.PI + 0.9);
}

function grille(g, w, h, veg) {
  const x0 = w * 0.18;
  const y0 = h * 0.12;
  const x1 = w * 0.82;
  const y1 = h * 0.8;
  g.lineWidth = 6;
  g.strokeStyle = veg ? VERT : ENCRE;
  g.strokeRect(x0, y0, x1 - x0, y1 - y0);
  if (!veg) {
    for (let i = 1; i < 6; i++) {
      const x = x0 + ((x1 - x0) * i) / 6;
      g.beginPath();
      g.moveTo(x, y0);
      g.lineTo(x, y1);
      g.stroke();
    }
    g.beginPath();
    g.moveTo(x0, (y0 + y1) / 2);
    g.lineTo(x1, (y0 + y1) / 2);
    g.stroke();
    return;
  }
  g.lineWidth = 7;
  for (let i = 0; i < 3; i++) {
    const x = x0 + ((x1 - x0) * (i + 0.5)) / 3;
    g.beginPath();
    g.moveTo(x, y1);
    g.bezierCurveTo(x - w * 0.12, h * 0.6, x + w * 0.12, h * 0.4, x, y0 + h * 0.12);
    g.stroke();
    spiral(g, x, y0 + h * 0.12, w * 0.035, i % 2 ? 1 : -1);
  }
  g.fillStyle = MAUVE;
  for (let i = 0; i < 3; i++) {
    g.beginPath();
    g.arc(x0 + ((x1 - x0) * (i + 0.5)) / 3, h * 0.5, w * 0.022, 0, Math.PI * 2);
    g.fill();
  }
}

function rampe(g, w, h, veg) {
  // marches
  g.strokeStyle = PIERRE;
  g.lineWidth = 4;
  g.beginPath();
  g.moveTo(w * 0.1, h * 0.86);
  for (let i = 0; i < 6; i++) {
    const x = w * (0.1 + i * 0.13);
    const y = h * (0.86 - i * 0.085);
    g.lineTo(x, y - h * 0.085);
    g.lineTo(x + w * 0.13, y - h * 0.085);
  }
  g.stroke();
  // main courante et barreaux
  const a = [w * 0.12, h * 0.62];
  const b = [w * 0.88, h * 0.16];
  const at = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  g.strokeStyle = veg ? VERT : ENCRE;
  g.lineWidth = 8;
  g.beginPath();
  g.moveTo(a[0], a[1]);
  if (veg) g.bezierCurveTo(w * 0.35, h * 0.7, w * 0.6, h * 0.05, b[0], b[1]);
  else g.lineTo(b[0], b[1]);
  g.stroke();
  g.lineWidth = 4;
  for (let i = 1; i < 6; i++) {
    const [x, y] = at(i / 6);
    const yb = y + h * 0.15;
    g.beginPath();
    g.moveTo(x, y);
    if (veg) {
      g.bezierCurveTo(x + w * 0.05, y + h * 0.04, x - w * 0.05, y + h * 0.09, x, yb);
      g.stroke();
      spiral(g, x, yb - h * 0.02, w * 0.02, i % 2 ? 1 : -1);
    } else {
      g.lineTo(x, yb);
      g.stroke();
    }
  }
}

function lettrage(g, w, h, veg) {
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  if (!veg) {
    g.fillStyle = ENCRE;
    g.font = `700 ${Math.round(h * 0.3)}px ${SANS}`;
    g.fillText('ART', w / 2, h * 0.45);
    return;
  }
  g.fillStyle = VERT;
  g.font = `italic 400 ${Math.round(h * 0.36)}px Didot, Georgia, serif`;
  g.fillText('Art', w / 2, h * 0.42);
  g.strokeStyle = OCRE;
  g.lineWidth = 5;
  g.beginPath();
  g.moveTo(w * 0.2, h * 0.66);
  g.bezierCurveTo(w * 0.4, h * 0.56, w * 0.6, h * 0.78, w * 0.8, h * 0.62);
  g.stroke();
  spiral(g, w * 0.8, h * 0.62, w * 0.03, 1);
  g.fillStyle = MAUVE;
  leaf(g, w * 0.2, h * 0.66, w * 0.1, Math.PI + 0.5);
}

const DESSINS = [lampe, grille, rampe, lettrage];

export default {
  validate: () => [],
  model: () => cycler(CASES, [0, 0, 0, 0], 2),
  draw(g, s, m) {
    g.fillStyle = PAPIER;
    g.fillRect(0, 0, s, s);
    CASES.forEach((k, i) => {
      const w = k.w * s;
      const h = k.h * s;
      const veg = m.etat[i] === 1;
      g.save();
      g.translate(k.x * s, k.y * s);
      g.fillStyle = veg ? '#F1E6CC' : '#E8E4D8';
      g.fillRect(4, 4, w - 8, h - 8);
      DESSINS[i](g, w, h, veg);
      g.textAlign = 'left';
      g.textBaseline = 'alphabetic';
      g.fillStyle = PIERRE;
      g.font = `400 20px ${MONO}`;
      g.fillText(`${PARTIES[i].toUpperCase()} · ${veg ? 'VÉGÉTAL' : 'INDUSTRIEL'}`, 20, h - 18);
      g.restore();
    });
  },
};
