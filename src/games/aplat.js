// Salle 9 — Aplatis l'icône : cinq interrupteurs retirent les effets de matière (skeuomorphisme)
import { cellAt } from '../toys.js';
import { ENCRE, PIERRE, SANS, MONO } from '../draw.js';
import { rangee } from './cells.js';

export const EFFETS = ['Ombre', 'Dégradé', 'Reflet', 'Texture', 'Relief'];
const SWITCHES = rangee(EFFETS.length, 0.8, 0.2);

export default {
  validate: () => [],
  model() {
    const actifs = EFFETS.map(() => true);
    return {
      actifs,
      get plat() { return actifs.every((a) => !a); },
      click(x, y) {
        const i = cellAt(SWITCHES, x, y);
        if (i < 0) return false;
        actifs[i] = !actifs[i];
        return true;
      },
    };
  },
  draw(g, s, m) {
    const [ombre, degrade, reflet, texture, relief] = m.actifs;
    g.fillStyle = '#E5E7EB';
    g.fillRect(0, 0, s, s);
    const size = s * 0.42;
    const x = (s - size) / 2;
    const y = s * 0.1;
    const r = size * 0.22;
    const icone = () => { g.beginPath(); g.roundRect(x, y, size, size, r); };
    g.save();
    if (ombre) { g.shadowColor = 'rgba(0, 0, 0, 0.45)'; g.shadowBlur = 40; g.shadowOffsetY = 18; }
    icone();
    if (degrade) {
      const gr = g.createLinearGradient(0, y, 0, y + size);
      gr.addColorStop(0, '#FCD34D');
      gr.addColorStop(1, '#B7791F');
      g.fillStyle = gr;
    } else g.fillStyle = '#F2C230';
    g.fill();
    g.restore();
    g.save();
    icone();
    g.clip();
    if (texture) {
      g.strokeStyle = 'rgba(80, 50, 10, 0.25)';
      g.lineWidth = 2;
      for (let k = -size; k < size; k += 10) { g.beginPath(); g.moveTo(x + k, y); g.lineTo(x + k + size, y + size); g.stroke(); }
      g.setLineDash([10, 8]);
      g.strokeStyle = 'rgba(255, 255, 255, 0.7)';
      g.lineWidth = 4;
      g.beginPath();
      g.roundRect(x + 18, y + 18, size - 36, size - 36, r * 0.7);
      g.stroke();
      g.setLineDash([]);
    }
    // feuille de notes
    const fx = x + size * 0.22;
    const fy = y + size * 0.2;
    const fw = size * 0.56;
    const fh = size * 0.62;
    if (ombre) { g.fillStyle = 'rgba(0, 0, 0, 0.18)'; g.fillRect(fx + 8, fy + 10, fw, fh); }
    g.fillStyle = '#FFFFFF';
    g.fillRect(fx, fy, fw, fh);
    g.fillStyle = texture ? '#9CA3AF' : '#D1D5DB';
    for (let k = 1; k <= 4; k++) g.fillRect(fx + fw * 0.12, fy + fh * (0.12 + k * 0.17), fw * 0.76, 6);
    if (relief) {
      g.lineWidth = 12;
      g.strokeStyle = 'rgba(255, 255, 255, 0.6)';
      g.beginPath(); g.moveTo(x, y + size); g.lineTo(x, y); g.lineTo(x + size, y); g.stroke();
      g.strokeStyle = 'rgba(0, 0, 0, 0.3)';
      g.beginPath(); g.moveTo(x + size, y); g.lineTo(x + size, y + size); g.lineTo(x, y + size); g.stroke();
    }
    if (reflet) {
      const gr = g.createLinearGradient(0, y, 0, y + size * 0.5);
      gr.addColorStop(0, 'rgba(255, 255, 255, 0.75)');
      gr.addColorStop(1, 'rgba(255, 255, 255, 0.05)');
      g.fillStyle = gr;
      g.beginPath();
      g.ellipse(x + size / 2, y, size * 0.7, size * 0.5, 0, 0, Math.PI);
      g.fill();
    }
    g.restore();
    g.textAlign = 'center';
    g.textBaseline = 'alphabetic';
    g.fillStyle = ENCRE;
    g.font = `500 34px ${SANS}`;
    g.fillText('Notes', s / 2, y + size + 56);
    g.font = `400 24px ${SANS}`;
    g.fillStyle = PIERRE;
    g.fillText(m.plat ? 'Flat design : tout est à plat.' : 'Skeuomorphisme : l’icône imite la matière.', s / 2, y + size + 96);
    SWITCHES.forEach((k, i) => {
      const cx = (k.x + k.w / 2) * s;
      const cy = (k.y + k.h * 0.4) * s;
      const w = k.w * s * 0.8;
      const h = 54;
      g.beginPath();
      g.roundRect(cx - w / 2, cy - h / 2, w, h, h / 2);
      g.fillStyle = m.actifs[i] ? ENCRE : '#FFFFFF';
      g.fill();
      g.strokeStyle = ENCRE;
      g.lineWidth = 3;
      g.stroke();
      g.textBaseline = 'middle';
      g.fillStyle = m.actifs[i] ? '#FFFFFF' : ENCRE;
      g.font = `500 22px ${SANS}`;
      g.fillText(EFFETS[i], cx, cy);
      g.fillStyle = PIERRE;
      g.font = `400 18px ${MONO}`;
      g.fillText(m.actifs[i] ? 'ACTIF' : 'ÉTEINT', cx, cy + 50);
    });
  },
};
