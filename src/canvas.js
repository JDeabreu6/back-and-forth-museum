// Dessins sur canvas utilisés comme textures : murs de texte, cartels, cartouches, motifs
import * as THREE from 'three';
import { SANS, MONO, PAPIER, ENCRE, PIERRE, ACCENT, lines, drawNeoplastique, drawMemphis, drawStoreFloor, drawWordmark, drawLabel, drawDoorSign, drawWood, drawBlackMarble, drawProjectWall, drawWallTitle, drawGlassLabel, drawPriceLabel, seeded } from './draw.js';
import { typo } from './content.js';

export { SANS, MONO };

export const fontsReady = () => document.fonts?.ready ?? Promise.resolve();

function sheet(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  g.textBaseline = 'top';
  return [c, g];
}

export function makeTexture(canvas) {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// Mur de texte : la taille du texte courant diminue jusqu'à ce que tout tienne
// fond: null = lettrage adhésif posé directement sur le mur (fond transparent)
export function wallTextCanvas({ surtitre, titre, texte, blocs = [] }, w, h, { fond = PAPIER } = {}) {
  const [c, g] = sheet(w, h);
  const pad = Math.round(w * 0.07);
  const inner = w - 2 * pad;
  for (let size = 30; size >= 14; size -= 2) {
    g.clearRect(0, 0, w, h);
    if (fond) { g.fillStyle = fond; g.fillRect(0, 0, w, h); }
    let y = pad;
    g.fillStyle = PIERRE;
    g.font = `400 24px ${MONO}`;
    g.fillText(typo(surtitre).toUpperCase(), pad, y);
    y += 52;
    g.fillStyle = ENCRE;
    g.font = `500 68px ${SANS}`;
    for (const l of lines(g, titre, inner)) { g.fillText(l, pad, y); y += 78; }
    y += 24;
    g.font = `400 ${size}px ${SANS}`;
    for (const l of lines(g, texte, inner)) { g.fillText(l, pad, y); y += size * 1.45; }
    for (const b of blocs) {
      y += size * 0.9;
      g.fillStyle = PIERRE;
      g.font = `400 ${Math.round(size * 0.75)}px ${MONO}`;
      g.fillText(b.label.toUpperCase(), pad, y);
      y += size * 1.2;
      g.fillStyle = ENCRE;
      g.font = `400 ${Math.round(size * 0.9)}px ${SANS}`;
      for (const l of lines(g, b.texte, inner)) { g.fillText(l, pad, y); y += size * 1.3; }
    }
    if (y <= h - pad) break;
  }
  return c;
}

// Petit cartel (0,36 × 0,20 m) : auteur, titre, date ; version éclairée au survol
// Cartel en noir sur verre (fond transparent) ; lit = survolé (filet orange)
export function cartelCanvas(o, lit, ratio = 0.26 / 0.36) {
  const w = 512, h = Math.round(w / ratio);
  const [c, g] = sheet(w, h);
  drawGlassLabel(g, w, h, o, lit);
  return c;
}

// Cartel d'un meuble de la boutique Today, noir sur verre (ratio largeur / hauteur de la plaque)
export function prixCanvas(c, ratio, lit = false) {
  const w = 768, h = Math.round(w / ratio);
  const [cv, g] = sheet(w, h);
  drawPriceLabel(g, w, h, c, lit);
  return cv;
}

// Cartouche affiché tant que l'image de l'œuvre n'est pas fournie
export function placeholderCanvas(o) {
  const w = o.ratio >= 1 ? 768 : Math.round(768 * o.ratio);
  const h = o.ratio >= 1 ? Math.round(768 / o.ratio) : 768;
  const [c, g] = sheet(w, h);
  g.fillStyle = '#D8D5CE';
  g.fillRect(0, 0, w, h);
  g.strokeStyle = PIERRE;
  g.lineWidth = 3;
  g.setLineDash([14, 10]);
  g.strokeRect(16, 16, w - 32, h - 32);
  g.textAlign = 'center';
  const x = w / 2;
  let y = h / 2 - 100;
  g.fillStyle = PIERRE;
  g.font = `400 20px ${MONO}`;
  g.fillText('IMAGE À FOURNIR', x, y);
  y += 44;
  g.fillStyle = ENCRE;
  g.font = `italic 400 26px ${SANS}`;
  for (const l of lines(g, o.titre, w - 80).slice(0, 3)) { g.fillText(l, x, y); y += 34; }
  g.font = `400 22px ${SANS}`;
  g.fillText(typo(`${o.auteur}, ${o.date}`), x, y + 8, w - 60);
  y += 52;
  g.fillStyle = PIERRE;
  g.font = `400 16px ${MONO}`;
  g.fillText(`assets/${o.image}`, x, y, w - 60);
  return c;
}

export function neoplastiqueCanvas(cases, couleurs, etat = cases.map((k) => k.motif), size = 1024, trait = 24) {
  const [c, g] = sheet(size, size);
  drawNeoplastique(g, cases, couleurs, etat, size, trait);
  return c;
}

export function memphisCanvas(size = 1024) {
  const [c, g] = sheet(size, size);
  drawMemphis(g, size);
  return c;
}

export function storeFloorCanvas(couleurs, size = 2048) {
  const [c, g] = sheet(size, size);
  drawStoreFloor(g, size, couleurs);
  return c;
}

export function wordmarkCanvas(couleurs, nom, note = true) {
  const [c, g] = sheet(1024, 340);
  drawWordmark(g, 1024, 340, couleurs, nom, note);
  return c;
}

export function labelCanvas(contenu) {
  const [c, g] = sheet(512, 290);
  drawLabel(g, 512, 290, contenu);
  return c;
}


// Panneau au-dessus d'une porte (proportions du panneau : w × h en mètres)
export function doorSignCanvas(label, ratio, noir = false) {
  const w = 1024, h = Math.round(w / ratio);
  const [c, g] = sheet(w, h);
  drawDoorSign(g, w, h, label, noir);
  return c;
}

export function woodCanvas(seed = 7) {
  const [c, g] = sheet(512, 512);
  drawWood(g, 512, 512, seeded(seed));
  return c;
}

export function blackMarbleCanvas(seed = 11) {
  const [c, g] = sheet(1024, 256);
  drawBlackMarble(g, 1024, 256, seeded(seed));
  return c;
}

export function projectWallCanvas(projet) {
  const w = 1024, h = Math.round(w * projet.hauteur / projet.largeur);
  const [c, g] = sheet(w, h);
  drawProjectWall(g, w, h, projet);
  return c;
}

export function wallTitleCanvas(texte, ratio, options = {}) {
  const w = 2048, h = Math.round(w / ratio);
  const [c, g] = sheet(w, h);
  drawWallTitle(g, w, h, texte, options);
  return c;
}
