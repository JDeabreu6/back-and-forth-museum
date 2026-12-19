// Lettres capitales géométriques (bâton), en polygones, pour découper des lettres en relief (logique pure)
// Unité : hauteur de capitale = 1 ; origine en bas à gauche de la lettre. Chaque lettre = { largeur, formes },
// une forme = { contour: [[x, y], …], trous: [[[x, y], …]] } (sens quelconque : la découpe se fait par forme).
const S = 0.17; // épaisseur du trait

const rect = (x, y, w, h) => ({ contour: [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], trous: [] });

// trait oblique de p à q, d'épaisseur horizontale S
const trait = ([px, py], [qx, qy]) => ({
  contour: [[px - S / 2, py], [px + S / 2, py], [qx + S / 2, qy], [qx - S / 2, qy]],
  trous: [],
});

const cercle = (cx, cy, r, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => {
  const a = a0 + ((a1 - a0) * i) / n;
  return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
});

// anneau (O) ou anneau ouvert (C) de centre (cx, cy)
function anneau(cx, cy, r, ouverture = 0) {
  if (!ouverture) {
    return { contour: cercle(cx, cy, r, 0, 2 * Math.PI, 48).slice(0, -1), trous: [cercle(cx, cy, r - S, 0, 2 * Math.PI, 48).slice(0, -1)] };
  }
  const a0 = ouverture, a1 = 2 * Math.PI - ouverture;
  return { contour: [...cercle(cx, cy, r, a0, a1, 40), ...cercle(cx, cy, r - S, a1, a0, 40)], trous: [] };
}

export const LETTRES = {
  W: { largeur: 1.04, formes: [trait([0.09, 1], [0.3, 0]), trait([0.3, 0], [0.52, 0.78]), trait([0.52, 0.78], [0.74, 0]), trait([0.74, 0], [0.95, 1])] },
  E: { largeur: 0.6, formes: [rect(0, 0, S, 1), rect(0, 1 - S, 0.6, S), rect(0, 0.5 - S / 2, 0.54, S), rect(0, 0, 0.6, S)] },
  L: { largeur: 0.56, formes: [rect(0, 0, S, 1), rect(0, 0, 0.56, S)] },
  C: { largeur: 0.9, formes: [anneau(0.5, 0.5, 0.5, 0.7)] },
  O: { largeur: 1, formes: [anneau(0.5, 0.5, 0.5)] },
  M: { largeur: 0.9, formes: [rect(0, 0, S, 1), rect(0.9 - S, 0, S, 1), trait([S / 2 + 0.02, 1], [0.45, 0.28]), trait([0.45, 0.28], [0.9 - S / 2 - 0.02, 1])] },
};

export const INTERLETTRE = 0.16;

// Disposition d'un mot : centre horizontal de chaque lettre, largeur totale (centré sur 0)
export function disposerMot(mot) {
  const ls = [...mot].map((c) => {
    const l = LETTRES[c];
    if (!l) throw new Error(`Lettre non dessinée : ${c}`);
    return { c, ...l };
  });
  const total = ls.reduce((s, l) => s + l.largeur, 0) + INTERLETTRE * (ls.length - 1);
  let x = -total / 2;
  return {
    total,
    lettres: ls.map((l) => {
      const centre = x + l.largeur / 2;
      x += l.largeur + INTERLETTRE;
      return { ...l, centre };
    }),
  };
}
