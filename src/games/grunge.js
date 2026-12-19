// Salle 8 — Dégrade la page : chaque clic retire une règle de la mise en page
import { ENCRE, PIERRE, SANS, MONO, seeded } from '../draw.js';

export const ETAPES = ['Page propre', 'Titre décalé', 'Colonnes qui se chevauchent', 'Lettres coupées', 'Rayures et taches', 'Photocopie'];

export default {
  validate: () => [],
  model() {
    let etape = 0;
    return {
      get etape() { return etape; },
      click() {
        etape = (etape + 1) % ETAPES.length;
        return true;
      },
    };
  },
  draw(g, s, m) {
    const e = m.etape;
    const rnd = seeded(1994);
    const pad = s * 0.08;
    g.fillStyle = '#FFFFFF';
    g.fillRect(0, 0, s, s);
    // titre
    g.save();
    g.fillStyle = ENCRE;
    g.textAlign = 'left';
    g.textBaseline = 'alphabetic';
    if (e >= 1) { g.translate(-s * 0.04, s * 0.03); g.rotate(-0.12); }
    let x = pad;
    [...'BRUIT'].forEach((ch, i) => {
      const brise = e >= 1 && i % 2 === 1;
      const size = e >= 1 ? s * (0.15 + (i % 3) * 0.05) : s * 0.15;
      g.font = `${brise ? 'italic 400' : '800'} ${Math.round(size)}px ${brise ? 'Georgia, serif' : SANS}`;
      g.fillText(ch, x, pad + s * 0.15);
      x += g.measureText(ch).width * (e >= 1 ? 0.85 : 1.02);
    });
    g.restore();
    // trois colonnes de texte
    const top = pad + s * 0.24;
    const colW = (s - 2 * pad - 48) / 3;
    for (let c = 0; c < 3; c++) {
      g.save();
      g.translate(pad + c * (colW + 24) + (e >= 2 ? [0, -colW * 0.35, colW * 0.15][c] : 0), top + (e >= 2 ? c * 30 : 0));
      g.rotate(e >= 2 ? [0, 0.05, -0.04][c] : 0);
      g.globalAlpha = e >= 2 ? 0.8 : 1;
      const lineH = e >= 3 && c === 2 ? 34 : 18;
      g.fillStyle = e >= 2 && c === 1 ? PIERRE : '#2E2B26';
      for (let y = 0; y < s * 0.5; y += lineH) g.fillRect(0, y, colW * (0.75 + rnd() * 0.25), lineH * 0.45);
      g.restore();
    }
    g.globalAlpha = 1;
    if (e >= 3) { // chiffres géants coupés par le bord
      g.save();
      g.beginPath();
      g.rect(s * 0.45, s * 0.55, s * 0.55, s * 0.45);
      g.clip();
      g.fillStyle = '#E4572E';
      g.font = `900 ${Math.round(s * 0.6)}px ${SANS}`;
      g.textBaseline = 'alphabetic';
      g.fillText('90', s * 0.42, s * 1.12);
      g.restore();
    }
    if (e >= 4) { // rayures et taches
      g.strokeStyle = ENCRE;
      for (let k = 0; k < 40; k++) {
        g.lineWidth = 1 + rnd() * 2;
        const x0 = rnd() * s;
        const y0 = rnd() * s;
        g.beginPath();
        g.moveTo(x0, y0);
        g.lineTo(x0 + (rnd() - 0.5) * s * 0.4, y0 + (rnd() - 0.5) * s * 0.1);
        g.stroke();
      }
      g.fillStyle = 'rgba(17, 17, 17, 0.6)';
      for (let k = 0; k < 12; k++) { g.beginPath(); g.arc(rnd() * s, rnd() * s, 6 + rnd() * 30, 0, Math.PI * 2); g.fill(); }
    }
    if (e >= 5) { // photocopie : bande inversée et grain
      g.globalCompositeOperation = 'difference';
      g.fillStyle = '#FFFFFF';
      g.fillRect(0, s * 0.4, s, s * 0.18);
      g.globalCompositeOperation = 'source-over';
      for (let k = 0; k < 1500; k++) {
        g.fillStyle = rnd() > 0.5 ? 'rgba(17,17,17,0.5)' : 'rgba(140,138,132,0.5)';
        g.fillRect(rnd() * s, rnd() * s, 2, 2);
      }
    }
    g.fillStyle = PIERRE;
    g.font = `400 20px ${MONO}`;
    g.textAlign = 'left';
    g.textBaseline = 'alphabetic';
    g.fillText(`ÉTAPE ${e} / ${ETAPES.length - 1} · ${ETAPES[e].toUpperCase()}`, 24, s - 20);
  },
};
