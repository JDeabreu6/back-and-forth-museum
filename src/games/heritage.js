// Salle 10 — D'où vient cette tendance ? Un clic allume sur le mini-plan les salles d'origine
import { cellAt } from '../toys.js';
import { typo } from '../content.js';
import { ENCRE, PAPIER, PIERRE, SANS, MONO, lines } from '../draw.js';

const LISTE = 0.62; // part de la hauteur occupée par la liste
const str = (v) => typeof v === 'string' && v.trim().length > 0;

export default {
  validate(def) {
    const t = def.tendances;
    if (!Array.isArray(t) || t.length < 2 || t.length > 6) return ['heritage : 2 à 6 tendances'];
    const errors = [];
    t.forEach((x, i) => {
      if (!str(x?.nom) || !str(x?.texte)) errors.push(`heritage : tendance ${i} sans nom ou sans texte`);
      if (!Array.isArray(x?.salles) || !x.salles.length || !x.salles.every((k) => Number.isInteger(k) && k >= 1 && k <= 9)) {
        errors.push(`heritage : tendance ${i}, salles de 1 à 9`);
      }
    });
    return errors;
  },
  model(def) {
    const n = def.tendances.length;
    const cases = Array.from({ length: n }, (_, i) => ({ x: 0, y: (i * LISTE) / n, w: 1, h: LISTE / n }));
    let selection = -1;
    return {
      cases,
      get selection() { return selection; },
      get highlight() { return selection < 0 ? [] : def.tendances[selection].salles.slice(); },
      click(x, y) {
        const i = cellAt(cases, x, y);
        if (i < 0) return false;
        selection = selection === i ? -1 : i;
        return true;
      },
    };
  },
  draw(g, s, m, def) {
    g.fillStyle = PAPIER;
    g.fillRect(0, 0, s, s);
    m.cases.forEach((k, i) => {
      const t = def.tendances[i];
      const y = k.y * s + 8;
      const h = k.h * s - 16;
      const on = i === m.selection;
      g.beginPath();
      g.roundRect(32, y, s - 64, h, 10);
      g.fillStyle = on ? ENCRE : '#FFFFFF';
      g.fill();
      g.strokeStyle = ENCRE;
      g.lineWidth = 3;
      g.stroke();
      g.textBaseline = 'middle';
      g.textAlign = 'left';
      g.fillStyle = on ? PAPIER : ENCRE;
      g.font = `500 32px ${SANS}`;
      g.fillText(typo(t.nom), 60, y + h / 2, s * 0.6);
      g.textAlign = 'right';
      g.fillStyle = on ? PAPIER : PIERRE;
      g.font = `400 22px ${MONO}`;
      g.fillText(`SALLE${t.salles.length > 1 ? 'S' : ''} ${t.salles.join(' · ')}`, s - 60, y + h / 2);
    });
    g.textAlign = 'left';
    g.textBaseline = 'top';
    const y0 = LISTE * s + 28;
    if (m.selection < 0) {
      g.fillStyle = PIERRE;
      g.font = `400 28px ${SANS}`;
      lines(g, 'Choisis une tendance : le plan, en bas à droite de l’écran, montre de quelles salles elle vient.', s - 96)
        .forEach((l, i) => g.fillText(l, 48, y0 + i * 40));
      return;
    }
    g.fillStyle = ENCRE;
    g.font = `400 30px ${SANS}`;
    const ls = lines(g, def.tendances[m.selection].texte, s - 96);
    ls.forEach((l, i) => g.fillText(l, 48, y0 + i * 42));
    g.fillStyle = PIERRE;
    g.font = `400 22px ${MONO}`;
    g.fillText('LES SALLES D’ORIGINE S’ALLUMENT SUR LE PLAN', 48, y0 + ls.length * 42 + 20);
  },
};
