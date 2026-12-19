// Salle 5 — Atelier de sérigraphie : 9 cases d'un même motif, un clic change les encres
import { ENCRES, serigraphieCases } from '../toys.js';
import { drawSerigraphie } from '../draw.js';
import { cycler } from './cells.js';

export default {
  validate: () => [],
  model() {
    const cases = serigraphieCases(3);
    return cycler(cases, cases.map((k) => k.motif), ENCRES.length);
  },
  draw(g, s, m) {
    drawSerigraphie(g, m.cases, m.etat, ENCRES, 0, 0, s);
  },
};
