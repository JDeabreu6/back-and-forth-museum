// Salle 6 — Lettre de rançon : chaque lettre découpée change de journal
import { ENCRE } from '../draw.js';
import { cycler } from './cells.js';

export const STYLES = [
  { font: '900 {s}px Impact, "Arial Black", sans-serif', fond: '#FFD23F', encre: '#111111', rot: -0.08 },
  { font: 'italic 700 {s}px Georgia, serif', fond: '#F4F1EA', encre: '#D52B1E', rot: 0.06 },
  { font: '700 {s}px "Courier New", monospace', fond: '#111111', encre: '#F4F1EA', rot: -0.03 },
  { font: '400 {s}px "Times New Roman", serif', fond: '#FF4FA3', encre: '#111111', rot: 0.1 },
  { font: '800 {s}px Helvetica, Arial, sans-serif', fond: '#FFFFFF', encre: '#111111', rot: -0.12 },
  { font: '700 {s}px "American Typewriter", "Courier New", serif', fond: '#8C8A84', encre: '#F4F1EA', rot: 0.04 },
];
const DEFAUT = ['NO', 'FUTURE'];

// Une case par lettre ; une ligne par mot, centrée
export function lettres(mots) {
  const max = Math.max(...mots.map((m) => m.length));
  const cases = [];
  mots.forEach((mot, r) => [...mot].forEach((ch, c) => {
    cases.push({ ch, x: ((max - mot.length) / 2 + c) / max, y: r / mots.length, w: 1 / max, h: 1 / mots.length, motif: (r * 5 + c * 2) % STYLES.length });
  }));
  return cases;
}

export default {
  validate(def) {
    const mots = def.mots ?? DEFAUT;
    const ok = Array.isArray(mots) && mots.length >= 1 && mots.length <= 3 && mots.every((m) => /^[A-ZÀ-Ý!?]{1,8}$/.test(m));
    return ok ? [] : ['rancon : 1 à 3 mots en capitales, 8 lettres au plus'];
  },
  model(def) {
    const cases = lettres(def.mots ?? DEFAUT);
    return cycler(cases, cases.map((k) => k.motif), STYLES.length);
  },
  draw(g, s, m) {
    g.fillStyle = '#E8E4D8';
    g.fillRect(0, 0, s, s);
    g.fillStyle = '#D0CCC2'; // colonnes de journal
    const colW = (s - 48) / 4;
    for (let y = 24; y < s - 12; y += 18) for (let c = 0; c < 4; c++) g.fillRect(24 + c * colW, y, colW - 24, 6);
    m.cases.forEach((k, i) => {
      const st = STYLES[m.etat[i]];
      const box = Math.min(k.w, k.h) * s * 0.82;
      g.save();
      // marge de 5 % de chaque côté : une lettre penchée ne sort pas du cadre
      g.translate((0.05 + 0.9 * (k.x + k.w / 2)) * s, (k.y + k.h / 2) * s);
      g.rotate(st.rot);
      g.fillStyle = 'rgba(0, 0, 0, 0.25)';
      g.fillRect(-box / 2 + 6, -box * 0.6 + 8, box, box * 1.2);
      g.fillStyle = st.fond;
      g.fillRect(-box / 2, -box * 0.6, box, box * 1.2);
      g.fillStyle = st.encre;
      g.font = st.font.replace('{s}', Math.round(box * 0.95));
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(k.ch, 0, box * 0.04, box * 0.95);
      g.restore();
    });
    g.strokeStyle = ENCRE; // agrafe
    g.lineWidth = 6;
    g.beginPath();
    g.moveTo(s * 0.06, s * 0.05);
    g.lineTo(s * 0.14, s * 0.03);
    g.stroke();
  },
};
