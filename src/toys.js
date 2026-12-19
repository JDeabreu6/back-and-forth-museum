// Modèles des éléments interactifs (logique pure)

export const NEOPLASTIQUE = {
  couleurs: ['#F4F1EA', '#D52B1E', '#F2C230', '#1F4E9C', '#111111'],
  // Composition dessinée pour la salle, d'après les règles de De Stijl (pas une copie d'un tableau)
  cases: [
    { x: 0, y: 0, w: 0.62, h: 0.58, motif: 0 },
    { x: 0.62, y: 0, w: 0.38, h: 0.3, motif: 2 },
    { x: 0.62, y: 0.3, w: 0.38, h: 0.28, motif: 0 },
    { x: 0, y: 0.58, w: 0.22, h: 0.42, motif: 3 },
    { x: 0.22, y: 0.58, w: 0.4, h: 0.24, motif: 0 },
    { x: 0.22, y: 0.82, w: 0.4, h: 0.18, motif: 4 },
    { x: 0.62, y: 0.58, w: 0.38, h: 0.42, motif: 1 },
  ],
};

export const ENCRES = [
  { fond: '#FF4FA3', trame: '#FFD23F', motif: '#111111' },
  { fond: '#2EC4F1', trame: '#F4F1EA', motif: '#E4572E' },
  { fond: '#FFD23F', trame: '#E4572E', motif: '#1F4E9C' },
  { fond: '#7BD389', trame: '#FF4FA3', motif: '#111111' },
  { fond: '#F4F1EA', trame: '#111111', motif: '#E4572E' },
  { fond: '#E4572E', trame: '#FFD23F', motif: '#2EC4F1' },
];

export function serigraphieCases(n = 3) {
  const cases = [];
  for (let row = 0; row < n; row++) {
    for (let col = 0; col < n; col++) {
      cases.push({ x: col / n, y: row / n, w: 1 / n, h: 1 / n, motif: (row * n + col) % ENCRES.length });
    }
  }
  return cases;
}

export function cellAt(cases, x, y) {
  const cx = Math.min(Math.max(x, 0), 1 - 1e-9);
  const cy = Math.min(Math.max(y, 0), 1 - 1e-9);
  return cases.findIndex((k) => cx >= k.x && cx < k.x + k.w && cy >= k.y && cy < k.y + k.h);
}

export function cycle(i, n) {
  return (i + 1) % n;
}

// UV Three.js (v vers le haut) → point de la grille placée sous un bandeau de titre
export function toyPoint(u, v, band) {
  const y = 1 - v;
  if (y < band) return null;
  return { x: u, y: (y - band) / (1 - band) };
}
