// Salle 2 — Compose ton tableau : grille néoplastique, un clic change la couleur d'une case
import { NEOPLASTIQUE } from '../toys.js';
import { drawNeoplastique } from '../draw.js';
import { cycler } from './cells.js';

export default {
  validate: () => [],
  model: () => cycler(NEOPLASTIQUE.cases, NEOPLASTIQUE.cases.map(() => 0), NEOPLASTIQUE.couleurs.length),
  draw(g, s, m) {
    drawNeoplastique(g, m.cases, NEOPLASTIQUE.couleurs, m.etat, s, 24);
  },
};
