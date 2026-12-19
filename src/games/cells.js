// Briques communes des jeux à cases
import { cellAt, cycle } from '../toys.js';

// Un clic sur une case fait avancer son état (0 → n − 1 → 0)
export function cycler(cases, etat, n) {
  return {
    cases,
    etat,
    click(x, y) {
      const i = cellAt(cases, x, y);
      if (i < 0) return false;
      etat[i] = cycle(etat[i], n);
      return true;
    },
  };
}

// Bandes horizontales empilées depuis le haut
export function bandes(hauteurs) {
  let y = 0;
  return hauteurs.map((h) => {
    const c = { x: 0, y, w: 1, h };
    y += h;
    return c;
  });
}

// n cases côte à côte sur une ligne
export function rangee(n, y, h) {
  return Array.from({ length: n }, (_, i) => ({ x: i / n, y, w: 1 / n, h }));
}
