// Dessin 2D sans Three.js (importable sous Node) : polices, couleurs, coupure, formes partagées
import { wrap } from './textwrap.js';
import { typo } from './content.js';

export const SANS = 'Inter, system-ui, -apple-system, "Helvetica Neue", sans-serif';
export const MONO = '"IBM Plex Mono", ui-monospace, Menlo, monospace';
export const PAPIER = '#F4F1EA';
export const ENCRE = '#111111';
export const PIERRE = '#8C8A84';
export const ACCENT = '#FF5A1F'; // interface seulement (cartel survolé)

export const lines = (g, text, maxWidth) => wrap(typo(text), maxWidth, (s) => g.measureText(s).width);

// Générateur pseudo-aléatoire déterministe (mulberry32) : même dessin à chaque image
export function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function star(g, cx, cy, r0, r1, branches) {
  g.beginPath();
  for (let i = 0; i < branches * 2; i++) {
    const a = (i * Math.PI) / branches - Math.PI / 2;
    const r = i % 2 ? r0 : r1;
    g.lineTo(cx + r * Math.cos(a), cy + r * Math.sin(a));
  }
  g.closePath();
  g.fill();
}

// Composition néoplastique ; les traits du bord sont à moitié dans la case → raccord en répétition
export function drawNeoplastique(g, cases, couleurs, etat, size, trait) {
  cases.forEach((k, i) => {
    g.fillStyle = couleurs[etat[i]];
    g.fillRect(k.x * size, k.y * size, k.w * size, k.h * size);
  });
  g.strokeStyle = ENCRE;
  g.lineWidth = trait;
  for (const k of cases) g.strokeRect(k.x * size, k.y * size, k.w * size, k.h * size);
}

// Planche de sérigraphie : même motif (étoile sur trame de points), encres variables par case
export function drawSerigraphie(g, cases, etat, encres, ox, oy, size) {
  g.fillStyle = ENCRE;
  g.fillRect(ox, oy, size, size);
  const gut = 10;
  cases.forEach((k, i) => {
    const e = encres[etat[i]];
    const x = ox + k.x * size + gut / 2;
    const y = oy + k.y * size + gut / 2;
    const w = k.w * size - gut;
    const h = k.h * size - gut;
    g.save();
    g.beginPath();
    g.rect(x, y, w, h);
    g.clip();
    g.fillStyle = e.fond;
    g.fillRect(x, y, w, h);
    g.fillStyle = e.trame;
    const pas = w / 11;
    for (let row = 0; row * pas < h + pas; row++) {
      for (let col = 0; col * pas < w + pas; col++) {
        g.beginPath();
        g.arc(x + col * pas + ((row % 2) * pas) / 2, y + row * pas, pas * 0.22, 0, Math.PI * 2);
        g.fill();
      }
    }
    const m = Math.min(w, h);
    g.fillStyle = e.motif;
    star(g, x + w / 2, y + h / 2, m * 0.2, m * 0.42, 12);
    g.fillStyle = e.fond;
    g.beginPath();
    g.arc(x + w / 2, y + h / 2, m * 0.12, 0, Math.PI * 2);
    g.fill();
    g.restore();
  });
}

export function toyHeader(g, w, band, titre, consigne) {
  g.textBaseline = 'top';
  g.textAlign = 'left';
  g.fillStyle = ENCRE;
  g.fillRect(0, 0, w, band);
  g.fillStyle = PAPIER;
  g.font = `500 44px ${SANS}`;
  g.fillText(typo(titre), 48, 30);
  g.fillStyle = '#D8D5CE';
  g.font = `400 24px ${SANS}`;
  lines(g, consigne, w - 96).slice(0, 2).forEach((l, i) => g.fillText(l, 48, 96 + i * 32));
}

// Motif dessiné d'après Memphis (gribouillis, triangles, pois, disques) ; chaque forme est
// répétée sur les 8 cases voisines pour que le motif se raccorde en répétition
export function drawMemphis(g, size) {
  const rnd = seeded(1981);
  const couleurs = ['#F28FB3', '#3DB8A9', '#FFD23F', '#1F4E9C', '#E4572E'];
  g.fillStyle = PAPIER;
  g.fillRect(0, 0, size, size);
  const items = Array.from({ length: 70 }, (_, i) => ({
    t: i < 40 ? 'gribouillis' : i < 52 ? 'triangle' : i < 64 ? 'pois' : 'disque',
    x: rnd() * size, y: rnd() * size, a: rnd() * Math.PI * 2, c: couleurs[Math.floor(rnd() * couleurs.length)],
  }));
  for (const it of items) {
    for (const dx of [-size, 0, size]) {
      for (const dy of [-size, 0, size]) {
        g.save();
        g.translate(it.x + dx, it.y + dy);
        g.rotate(it.a);
        if (it.t === 'gribouillis') {
          g.strokeStyle = ENCRE;
          g.lineWidth = 6;
          g.lineCap = 'round';
          g.beginPath();
          for (let k = 0; k <= 4; k++) g.lineTo(-40 + k * 20, k % 2 ? -12 : 12);
          g.stroke();
        } else if (it.t === 'triangle') {
          g.fillStyle = it.c;
          g.beginPath();
          g.moveTo(0, -38);
          g.lineTo(34, 24);
          g.lineTo(-34, 24);
          g.closePath();
          g.fill();
        } else if (it.t === 'pois') {
          g.fillStyle = ENCRE;
          for (let k = 0; k < 9; k++) {
            g.beginPath();
            g.arc((k % 3) * 18 - 18, Math.floor(k / 3) * 18 - 18, 5, 0, Math.PI * 2);
            g.fill();
          }
        } else {
          g.fillStyle = it.c;
          g.beginPath();
          g.arc(0, 0, 46, 0, Math.PI * 2);
          g.fill();
          g.strokeStyle = ENCRE;
          g.lineWidth = 5;
          g.stroke();
        }
        g.restore();
      }
    }
  }
}

// Sol de la boutique : disque couleur de fond, couronne de points en accent près du mur, cercle sous l'îlot
export function drawStoreFloor(g, s, c) {
  const m = s / 2;
  g.fillStyle = c.fond;
  g.fillRect(0, 0, s, s);
  g.fillStyle = c.rouge;
  for (const [k, rr] of [0.86, 0.9, 0.94].entries()) {
    const n = Math.round((2 * Math.PI * rr * m) / 22);
    for (let i = 0; i < n; i++) {
      const a = ((i + (k % 2) / 2) * 2 * Math.PI) / n;
      g.beginPath();
      g.arc(m + rr * m * Math.cos(a), m + rr * m * Math.sin(a), 4.5, 0, Math.PI * 2);
      g.fill();
    }
  }
  g.strokeStyle = c.noir;
  g.lineWidth = 6;
  g.beginPath();
  g.arc(m, m, m * 0.15, 0, Math.PI * 2);
  g.stroke();
}

// Mot « TODAY » provisoire, sans dessin de logo (le logo est conçu par Jordan)
export function drawWordmark(g, w, h, c, nom, note) {
  g.fillStyle = c.fond;
  g.fillRect(0, 0, w, h);
  g.fillStyle = c.noir;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = `700 ${Math.round(h * (note ? 0.42 : 0.5))}px ${SANS}`;
  g.fillText(nom.toUpperCase(), w / 2, h * (note ? 0.42 : 0.52), w * 0.9);
  if (note) {
    g.fillStyle = PIERRE;
    g.font = `400 ${Math.round(h * 0.08)}px ${MONO}`;
    g.fillText('LOGO À FOURNIR · assets/today/logo.png', w / 2, h * 0.82, w * 0.9);
  }
}

// Petite étiquette posée (socles du mobilier)
export function drawLabel(g, w, h, { surtitre, titre, ligne }) {
  g.fillStyle = '#FFFFFF';
  g.fillRect(0, 0, w, h);
  g.textAlign = 'left';
  g.textBaseline = 'top';
  g.fillStyle = PIERRE;
  g.font = `400 ${Math.round(h * 0.11)}px ${MONO}`;
  g.fillText(typo(surtitre).toUpperCase(), w * 0.07, h * 0.12, w * 0.86);
  g.fillStyle = ENCRE;
  g.font = `500 ${Math.round(h * 0.24)}px ${SANS}`;
  g.fillText(typo(titre), w * 0.07, h * 0.32, w * 0.86);
  g.fillStyle = PIERRE;
  g.font = `400 ${Math.round(h * 0.1)}px ${MONO}`;
  g.fillText(typo(ligne), w * 0.07, h * 0.72, w * 0.86);
}


// Panneau au-dessus d'une porte : lettrage sur le mur (fond transparent), centré
// noir : tout le texte en encre noire (panneaux sur verre) ; sinon surtitre et dates en gris.
// image (canevas du logo, facultatif) : dessinée à la place du titre (logo Today noir, demande de Jordan, 13 déc.)
const LOGO_PANNEAU = { haut: 0.34, hauteur: 0.38 }; // en fraction de la hauteur du panneau
function doorSignLines(h, { surtitre, titre, soustitre, image }, noir = false) {
  const gris = noir ? ENCRE : PIERRE;
  const lignes = [
    { texte: typo(surtitre).toUpperCase(), font: `400 ${Math.round(h * 0.15)}px ${MONO}`, y: h * 0.24, couleur: gris },
    image ? { image, y: h * LOGO_PANNEAU.haut, hauteur: h * LOGO_PANNEAU.hauteur }
      : { texte: typo(titre), font: `600 ${Math.round(h * 0.4)}px ${SANS}`, y: h * 0.68, couleur: ENCRE },
  ];
  if (soustitre) lignes.push({ texte: typo(soustitre), font: `400 ${Math.round(h * 0.13)}px ${MONO}`, y: h * 0.92, couleur: gris });
  return lignes;
}

export function drawDoorSign(g, w, h, label, noir = false) {
  g.clearRect(0, 0, w, h);
  g.textAlign = 'center';
  g.textBaseline = 'alphabetic';
  for (const l of doorSignLines(h, label, noir)) {
    if (l.image) {
      const lw = Math.min(l.hauteur * l.image.width / l.image.height, w * 0.96);
      g.drawImage(l.image, (w - lw) / 2, l.y, lw, l.hauteur);
      continue;
    }
    g.fillStyle = l.couleur;
    g.font = l.font;
    g.fillText(l.texte, w / 2, l.y, w * 0.96);
  }
}

// Cadre du texte d'un panneau (px, dans le dessin de drawDoorSign) : { x0, x1, y0, y1 }
export function doorSignTextBox(g, w, h, label) {
  let x0 = w, x1 = 0, y0 = h, y1 = 0;
  g.textAlign = 'center';
  g.textBaseline = 'alphabetic';
  for (const l of doorSignLines(h, label)) {
    if (l.image) {
      const demi = Math.min(l.hauteur * l.image.width / l.image.height, w * 0.96) / 2;
      x0 = Math.min(x0, w / 2 - demi);
      x1 = Math.max(x1, w / 2 + demi);
      y0 = Math.min(y0, l.y);
      y1 = Math.max(y1, l.y + l.hauteur);
      continue;
    }
    g.font = l.font;
    const m = g.measureText(l.texte);
    const demi = Math.min(m.actualBoundingBoxLeft + m.actualBoundingBoxRight, w * 0.96) / 2;
    x0 = Math.min(x0, w / 2 - demi);
    x1 = Math.max(x1, w / 2 + demi);
    y0 = Math.min(y0, l.y - m.actualBoundingBoxAscent);
    y1 = Math.max(y1, l.y + m.actualBoundingBoxDescent);
  }
  return { x0, x1, y0, y1 };
}

// Bois clair (chêne) à fil vertical, pour les lattes du comptoir du hall
export function drawWood(g, w, h, rnd) {
  g.fillStyle = '#B4865A';
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < w * 0.6; i++) {
    const x = rnd() * w;
    const sombre = rnd() < 0.55;
    g.strokeStyle = sombre ? `rgba(92, 56, 28, ${0.08 + rnd() * 0.18})` : `rgba(235, 200, 150, ${0.06 + rnd() * 0.12})`;
    g.lineWidth = 0.5 + rnd() * 2;
    g.beginPath();
    let px = x;
    g.moveTo(px, 0);
    for (let y = 0; y <= h; y += h / 16) { px += (rnd() - 0.5) * 3; g.lineTo(px, y); }
    g.stroke();
  }
}

// Marbre noir veiné de blanc, pour le plateau du comptoir du hall
export function drawBlackMarble(g, w, h, rnd) {
  g.fillStyle = '#121212';
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 40; i++) { // nuages plus clairs
    const x = rnd() * w, y = rnd() * h, r = (0.05 + rnd() * 0.2) * w;
    const grad = g.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, `rgba(60, 60, 58, ${0.15 + rnd() * 0.2})`);
    grad.addColorStop(1, 'rgba(60, 60, 58, 0)');
    g.fillStyle = grad;
    g.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  const veine = (x, y, angle, longueur, largeur, alpha) => {
    g.strokeStyle = `rgba(236, 232, 224, ${alpha})`;
    g.lineWidth = largeur;
    g.beginPath();
    g.moveTo(x, y);
    for (let s = 0; s < longueur; s += 6) {
      angle += (rnd() - 0.5) * 0.5;
      x += Math.cos(angle) * 6;
      y += Math.sin(angle) * 6;
      g.lineTo(x, y);
      if (rnd() < 0.015 && largeur > 0.8) veine(x, y, angle + (rnd() - 0.5) * 1.6, longueur * 0.4, largeur * 0.5, alpha * 0.8);
    }
    g.stroke();
  };
  for (let i = 0; i < 9; i++) veine(rnd() * w * 0.2, rnd() * h, -0.3 + rnd() * 0.6, w * (0.7 + rnd() * 0.6), 0.8 + rnd() * 2.2, 0.35 + rnd() * 0.4);
  for (let i = 0; i < 25; i++) veine(rnd() * w, rnd() * h, rnd() * Math.PI * 2, w * 0.25, 0.5, 0.18);
}

// Infos du projet en lettrage sur le mur du hall (fond transparent) : en-tête, puis une grille
// intitulé / valeur, chaque ligne entre deux filets
export function drawProjectWall(g, w, h, { entete, lignes }) {
  g.clearRect(0, 0, w, h);
  g.textAlign = 'left';
  g.textBaseline = 'alphabetic';
  const filet = Math.max(1.5, w * 0.0018);
  const col = w * 0.3;
  g.fillStyle = ENCRE;
  g.font = `500 ${Math.round(w * 0.042)}px ${SANS}`;
  g.fillText(typo(entete), 0, h * 0.11, w);
  const haut = h * 0.2;
  const pas = (h - haut) / lignes.length;
  g.fillRect(0, haut, w, filet * 2);
  lignes.forEach(([label, valeur], i) => {
    const y0 = haut + i * pas;
    const base = y0 + pas * 0.62;
    g.fillStyle = PIERRE;
    g.font = `400 ${Math.round(w * 0.022)}px ${MONO}`;
    g.fillText(typo(label).toUpperCase(), 0, base, col - w * 0.02);
    g.fillStyle = ENCRE;
    g.font = `400 ${Math.round(w * 0.038)}px ${SANS}`;
    g.fillText(typo(valeur), col, base, w - col);
    g.fillRect(0, y0 + pas - filet, w, filet);
  });
}

// Grand lettrage centré (titre au mur), fond transparent
// Titre en grand ; sous-titre facultatif en dessous, plus petit et plus léger. Avec `sousLeNom`, le sous-titre
// est décalé à droite : ce début du sous-titre finit sous la fin du nom, la suite dépasse ; `decalage` (0 à 1) réduit
// ce décalage vers le centre. L'ensemble est centré.
export function drawWallTitle(g, w, h, texte, { sousTitre = null, sousLeNom = '', decalage: part = 1 } = {}) {
  g.clearRect(0, 0, w, h);
  g.textBaseline = 'middle';
  g.fillStyle = ENCRE;
  const titre = typo(texte), sous = typo(sousTitre ?? '');
  const police = (s) => `600 ${Math.round(s)}px ${SANS}`, policeSous = (s) => `400 ${Math.round(s * 0.36)}px ${SANS}`;
  const mesure = (s) => {
    g.font = police(s); const T = g.measureText(titre).width;
    g.font = policeSous(s);
    const S = g.measureText(sous).width, P = sousLeNom ? g.measureText(typo(sousLeNom)).width : 0;
    const decalage = sousLeNom ? (T - P) * part : 0; // début du sous-titre, depuis le bord gauche du nom
    return { T, S, decalage, total: Math.max(T, decalage + S) };
  };
  let size = (sousTitre ? h * 0.72 : h) * 0.78;
  let m = mesure(size);
  if (m.total > w * 0.98) { size *= (w * 0.98) / m.total; m = mesure(size); }
  const x0 = (w - m.total) / 2;
  const yTitre = sousTitre ? h * 0.36 : h * 0.54;
  g.textAlign = 'left';
  g.font = police(size);
  g.fillText(titre, sousLeNom ? x0 : (w - m.T) / 2, yTitre);
  if (!sousTitre) return;
  g.font = policeSous(size);
  g.fillText(sous, sousLeNom ? x0 + m.decalage : (w - m.S) / 2, yTitre + size * 0.5 + size * 0.36 * 0.8);
}

// Cartel imprimé en noir sur une plaque de verre (fond transparent), composition centrée :
// auteur, filet, titre et date, technique, lieu, puis le texte (réduit jusqu'à tenir, sinon coupé)
export function drawGlassLabel(g, w, h, o, lit = false) {
  g.clearRect(0, 0, w, h);
  g.textBaseline = 'alphabetic';
  g.textAlign = 'center';
  const cx = w / 2;
  const pad = w * 0.1;
  const inner = w - 2 * pad;
  const GRIS = '#4A4A48';
  let y = h * 0.1;
  g.fillStyle = ENCRE;
  g.font = `600 ${Math.round(w * 0.068)}px ${SANS}`;
  for (const l of lines(g, o.auteur, inner).slice(0, 2)) { g.fillText(l, cx, y); y += w * 0.08; }
  g.fillStyle = lit ? ACCENT : ENCRE;
  g.fillRect(cx - w * 0.04, y - w * 0.035, w * 0.08, Math.max(2, w * 0.005));
  y += w * 0.06;
  g.fillStyle = ENCRE;
  g.font = `italic 600 ${Math.round(w * 0.042)}px ${SANS}`;
  const titre = lines(g, o.titre, inner).slice(0, 3);
  titre.forEach((l, i) => {
    const fin = i === titre.length - 1 && o.date ? `${l}, ` : l;
    if (i === titre.length - 1 && o.date) {
      // titre en italique, date en romain, sur la même ligne
      g.font = `italic 600 ${Math.round(w * 0.042)}px ${SANS}`;
      const a = g.measureText(fin).width;
      g.font = `400 ${Math.round(w * 0.042)}px ${SANS}`;
      const b = g.measureText(typo(o.date)).width;
      let x = cx - (a + b) / 2;
      g.textAlign = 'left';
      g.font = `italic 600 ${Math.round(w * 0.042)}px ${SANS}`;
      g.fillText(fin, x, y);
      g.font = `400 ${Math.round(w * 0.042)}px ${SANS}`;
      g.fillText(typo(o.date), x + a, y);
      g.textAlign = 'center';
    } else g.fillText(l, cx, y);
    y += w * 0.054;
  });
  g.fillStyle = GRIS;
  g.font = `400 ${Math.round(w * 0.034)}px ${SANS}`;
  for (const champ of [o.technique, o.lieu].filter(Boolean)) {
    for (const l of lines(g, champ, inner).slice(0, 3)) { g.fillText(l, cx, y); y += w * 0.045; }
  }
  y += w * 0.05;
  // texte : justifié à gauche, comme sur les cartels de galerie
  g.textAlign = 'left';
  g.fillStyle = ENCRE;
  const bas = h - pad * 0.8;
  for (let size = w * 0.036; size >= w * 0.026; size -= w * 0.002) {
    g.font = `400 ${Math.round(size)}px ${SANS}`;
    const ls = lines(g, o.texte, inner);
    const pas = size * 1.42;
    const place = Math.floor((bas - y) / pas);
    if (ls.length <= place || size - w * 0.002 < w * 0.026) {
      const vus = ls.slice(0, Math.max(0, place));
      if (vus.length < ls.length && vus.length) vus[vus.length - 1] = vus[vus.length - 1].replace(/\s*\S*$/, ' …');
      vus.forEach((l, i) => g.fillText(l, pad, y + size + i * pas));
      break;
    }
  }
}

// Cartel d'un meuble de la boutique Today (noir sur verre, fond transparent) : nom en anglais, designer et
// année, filet, description, prix (c = { nom, designer, annee, prix (texte), description })
export function drawPriceLabel(g, w, h, c, lit = false) {
  g.clearRect(0, 0, w, h);
  g.textBaseline = 'alphabetic';
  g.textAlign = 'left';
  const pad = w * 0.09;
  const inner = w - 2 * pad;
  const GRIS = '#4A4A48';
  let y = pad + w * 0.06;
  g.fillStyle = ENCRE;
  g.font = `700 ${Math.round(w * 0.075)}px ${SANS}`;
  for (const l of lines(g, c.nom, inner).slice(0, 2)) { g.fillText(l, pad, y); y += w * 0.085; }
  const auteur = [c.designer, c.annee].filter(Boolean).join(', ');
  if (auteur) {
    g.fillStyle = GRIS;
    g.font = `400 ${Math.round(w * 0.042)}px ${SANS}`;
    g.fillText(typo(auteur), pad, y - w * 0.01, inner);
    y += w * 0.04;
  }
  g.fillStyle = lit ? ACCENT : ENCRE; // filet orange quand le cartel est visé
  g.fillRect(pad, y, w * 0.08, Math.max(2, w * 0.005));
  g.fillStyle = ENCRE;
  y += w * 0.075;
  g.font = `400 ${Math.round(w * 0.042)}px ${SANS}`;
  const bas = h - pad - w * 0.1;
  for (const l of lines(g, c.description, inner)) {
    if (y > bas) break;
    g.fillText(l, pad, y);
    y += w * 0.056;
  }
  g.font = `700 ${Math.round(w * 0.065)}px ${SANS}`;
  g.fillText(c.prix, pad, h - pad);
}
