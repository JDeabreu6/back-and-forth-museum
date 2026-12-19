// Plan de la rotonde (boutique Today), logique pure, sans Three.js.
// Décisions de Jordan (11-12 déc., plans docs/boutique/*.svg) : la rotonde est vidée ; son mur est creusé
// de 6 niches pour le mobilier (2 par mur) et, face à l'entrée par la salle 10,
// d'une grande niche qui encadre le logo Today (le « mur signature »). Murs et niches blancs, logo et slogan
// orange (13 déc. au soir ; avant : niche orange et logo blanc).
import { CONFIG } from './config.js';
import { sectorCenter, polarToWorld } from './geometry.js';
import today from '../rooms/today.js';

const { rotundaRadius: RR, doorWidth: DW, wallHeight: H, passageSectors } = CONFIG;
const TAU = Math.PI * 2;
const norm = (a) => ((a % TAU) + TAU) % TAU;

// Angles des quatre passages qui débouchent dans la rotonde (salles 2, 5, 8, 10)
export const PASSAGES = passageSectors.map((k) => sectorCenter(k));

// Logo de la niche : orange, slogan orange ; 518,19 × 191,49 (viewBox du SVG de Jordan)
export const LOGO = { fichier: 'today/logo/logo-orange-slogan-orange.svg', ratio: 518.19 / 191.49 };

export const ROTONDE = {
  bas: 0.2,         // seuil des niches au-dessus du sol
  hauteur: 4.4,     // hauteur des niches (40 cm de mur au-dessus, sous le plafond de 5 m)
  profondeur: 1.5,  // depuis le mur de la rotonde
  niche: { largeur: 4 },                    // fond droit ; sans meuble (avec un meuble : à sa taille, voir MARGES)
  signature: { entre: [2, 5], marge: 0.2, couleur: null },
  // nombre de niches de chaque mur (un meuble par niche, demande de Jordan, 15 déc.), murs repérés par les
  // salles de leurs passages ; sur ces murs, les espaces de mur entre passages et niches sont égaux. Petit mur
  // (salles 8 et 10) : 2 (une seule jusqu'au 15 déc.) ; grands murs : 4 (2 d'abord). Autre mur : 2, au tiers.
  murs: [{ entre: [5, 8], niches: 4 }, { entre: [8, 10], niches: 2 }, { entre: [10, 2], niches: 4 }],
  sol: { couleur: '#FFFFFF', rugosite: 0.12, eclat: 0.08 }, // blanc verni brillant (reflets : reflection.js) ; éclat : blanc comme les murs malgré l'éclairage rasant (13 déc.)
};

// Mobilier agrandi pour l'exposition (×1,3 pour chaque meuble, demande de Jordan, 15 déc. ; ×1,5 d'abord ; une pièce peut
// avoir son propre champ `echelle`). Les `dimensions` des données sont celles du modèle, avant agrandissement.
export const ECHELLE_MOBILIER = 1.3;
// Niche qui reçoit un meuble (demande de Jordan, 15 déc.) : centrée à 1,8 m du sol (MILIEU_NICHE ; elle est
// partie du sol, du seuil de 20 cm, de la mi-hauteur du mur, de 2 m), elle suit le meuble (agrandi), avec ces marges (m) : de chaque côté,
// au-dessus, entre le meuble et le fond, entre le devant du meuble et le mur de la rotonde (sur l'axe de la
// niche). Le mur n'a que 2 m d'épaisseur : si le meuble est trop profond, la niche creuse au maximum (NICHE_MAX)
// et la marge de devant se réduit ; il ne doit pas dépasser du mur (il flotterait dans le vide).
export const MARGES = { cotes: 0.5, haut: 0.5, fond: 0.05, avant: 0.25 }; // fond : 5 cm (20 cm jusqu'au 15 déc.)
// Les niches creusent au plus jusque-là (coins du fond) : la masse du mur s'arrête au mur des salles
export const NICHE_MAX = CONFIG.innerRadius - CONFIG.wallThickness;
// Hauteur du milieu d'une niche qui reçoit un meuble : 1,8 m (demande de Jordan, 15 déc. ; à mi-hauteur du
// mur, 2,5 m, d'abord, puis 2 m) ; une pièce peut la déplacer par son champ `decalage` (m, + vers le haut)
export const MILIEU_NICHE = 1.8;
const milieuNiche = (p) => MILIEU_NICHE + (p.decalage ?? 0);
// Dépassement admis d'un meuble devant le mur de la rotonde (m) : aucun depuis que la niche est remontée
// (0,5 m quand elle partait du sol)
export const DEPASSEMENT_MAX = 0;

// Emprise au sol d'un meuble, avant agrandissement : ses `dimensions`, tournées de `rotation` degrés autour de la
// verticale s'il est posé de biais ou de profil (le pouf, de profil : demande de Jordan, 15 déc.)
export function empriseMeuble(p) {
  const r = ((p.rotation ?? 0) * Math.PI) / 180, c = Math.abs(Math.cos(r)), s = Math.abs(Math.sin(r));
  const { largeur: w, profondeur: d, hauteur } = p.dimensions;
  return { largeur: c * w + s * d, profondeur: s * w + c * d, hauteur };
}

// Taille d'un meuble une fois agrandi (emprise, tournée s'il le faut) : { largeur, profondeur, hauteur, echelle }
export function tailleMeuble(p) {
  const k = p.echelle ?? ECHELLE_MOBILIER;
  const d = empriseMeuble(p);
  return { largeur: d.largeur * k, profondeur: d.profondeur * k, hauteur: d.hauteur * k, echelle: k };
}

// Luminaire au plafond, au centre (à la place de l'oculus, demande de Jordan, 15 déc., d'après sa photo) :
// anneau fin plaqué au plafond, liseré de métal champagne, diffuseur lumineux dessous, halo sur le plafond
export const LUMINAIRE = {
  diametre: 9,         // extérieur, en mètres (6 m le 15 déc., agrandi à la demande de Jordan)
  largeur: 0.16,       // largeur de l'anneau
  epaisseur: 0.06,     // descente sous le plafond
  lisere: 0.012,       // bord de métal autour du diffuseur
  couleur: '#E5611B',  // orange de la charte Today (champagne #C8B48C jusqu'au 15 déc.), laqué
  halo: { interieur: 3, largeur: 2.5, intensite: 0.22 }, // lumière sur le plafond : vers le centre, et au-delà de l'anneau
};

// Largeur de la grande niche, vue de face (corde) : le logo à 20 cm des bords, au ratio du logo
export function signatureWidth(R = ROTONDE, logo = LOGO) {
  const m = R.signature.marge;
  return (R.hauteur - 2 * m) * logo.ratio + 2 * m;
}

// Murs entre deux passages consécutifs, dans le sens horaire : { a0, a1 } (centres des passages)
export function rotundaWalls() {
  const c = [...PASSAGES].map(norm).sort((a, b) => a - b);
  return c.map((a0, i) => ({ a0, a1: i === c.length - 1 ? c[0] + TAU : c[i + 1] }));
}

// Les niches : { a (axe), largeur (corde, m), profondeur (m, depuis le mur de la rotonde sur l'axe),
// bas et hauteur (m), fond: 'droit' | 'courbe', signature, mur: { a0, a1 }, numero (N1 à N6, dans l'ordre des
// angles), meuble }.
// Une seule grande au mur signature ; sur les autres, le nombre donné par R.murs, placées pour que les espaces de
// mur (passage, niche, …, niche, passage) soient égaux ; numérotées d'après leur place au tiers, au quart…
// Une niche qui reçoit un meuble (champ `niche` d'une pièce du mobilier) prend sa taille, plus les MARGES.
export function niches(R = ROTONDE, mobilier = today.mobilier) {
  const entre = ([k0, k1], mur) => [k0, k1].map((k) => norm(sectorCenter(k)))
    .every((c, i) => Math.abs(norm(i ? mur.a1 : mur.a0) - c) < 1e-9);
  const [s0, s1] = R.signature.entre.map((k) => norm(sectorCenter(k)));
  const out = [];
  for (const mur of rotundaWalls()) {
    const span = mur.a1 - mur.a0;
    if (Math.abs(norm(mur.a0) - s0) < 1e-9 && Math.abs(norm(mur.a1) - s1) < 1e-9) {
      out.push({ a: norm(mur.a0 + span / 2), largeur: signatureWidth(R), profondeur: R.profondeur, bas: R.bas, hauteur: R.hauteur, fond: 'courbe', signature: true, mur });
      continue;
    }
    const regle = (R.murs ?? []).find((x) => entre(x.entre, mur));
    const n = regle ? regle.niches : 2;
    for (let j = 1; j <= n; j++) out.push({ a: norm(mur.a0 + (span * j) / (n + 1)), largeur: R.niche.largeur, profondeur: R.profondeur, bas: R.bas, hauteur: R.hauteur, fond: 'droit', signature: false, mur, egaux: !!regle });
  }
  out.sort((p, q) => p.a - q.a);
  out.filter((n) => !n.signature).forEach((n, i) => {
    n.numero = i + 1;
    const meuble = (mobilier ?? []).find((p) => p.niche === n.numero);
    if (!meuble) return;
    const d = tailleMeuble(meuble);
    const largeur = d.largeur + 2 * MARGES.cotes;
    const max = Math.sqrt(NICHE_MAX ** 2 - (largeur / 2) ** 2) - RR - 1e-6; // coins du fond contre la limite
    Object.assign(n, {
      // `plafond` (m) : le plafond de la niche relevé d'autant, son sol ne bouge pas (table Tulipe, demande de Jordan)
      meuble, largeur, hauteur: d.hauteur + MARGES.haut + (meuble.plafond ?? 0), bas: milieuNiche(meuble) - (d.hauteur + MARGES.haut) / 2,
      profondeur: Math.min(MARGES.avant + d.profondeur + MARGES.fond, max),
    });
  });
  // espaces égaux, une fois les largeurs connues : g = (mur utile − ouvertures) / (niches + 1)
  for (const mur of new Set(out.filter((x) => x.egaux).map((x) => x.mur))) {
    const ns = out.filter((x) => x.mur === mur);
    const gp = passageHalfAngle();
    const h = ns.map((x) => halfAngle(x));
    const g = (mur.a1 - mur.a0 - 2 * gp - 2 * h.reduce((t, v) => t + v, 0)) / (ns.length + 1);
    let a = mur.a0 + gp;
    ns.forEach((x, i) => { a += g + h[i]; x.a = norm(a); a += h[i]; });
  }
  return out;
}

// Pose d'un meuble dans sa niche : centre de son emprise au sol, sur le seuil de la niche (y), dos au fond à
// MARGES.fond, face (+Z du modèle) tournée vers le centre de la rotonde ; `depasse` : de combien son devant
// sort du mur de la rotonde, sur l'axe (0 s'il reste dans la niche)
export function poseMeuble(n, r = RR) {
  const d = tailleMeuble(n.meuble);
  const s = r + n.profondeur - MARGES.fond - d.profondeur / 2;
  return { ...polarToWorld(s, n.a), y: n.bas, yaw: -n.a, s, echelle: d.echelle, depasse: Math.max(0, r - (s - d.profondeur / 2)) };
}

// Spots encastrés au plafond d'une niche meublée (demande de Jordan, 15 déc.) : un par `ecart` m de largeur du
// meuble environ (un seul au-dessus d'un fauteuil, 3 pour le canapé), répartis sur la largeur de la niche, au-dessus du meuble, un peu en avant de son milieu (`avance` : part de sa profondeur),
// dirigés droit vers le sol : le sol autour du meuble est éclairé, son ombre portée se dessine dessous et autour
// (vraie lumière SpotLight avec ombre, de portée limitée à la niche : store.js)
export const SPOTS = {
  ecart: 1.2, avance: 0.25, diametre: 0.09, couleur: '#FFF3E2',
  intensite: 2, angle: 45, penombre: 0.8, portee: 2.6, // candela, degrés, 0 à 1, mètres (portée au plus : elle
  // s'arrête aussi 10 cm au-dessus du sol de la rotonde, que la lumière ne doit pas toucher)
  ombre: 1024, // taille de l'image d'ombre de chaque spot (pixels)
  // part de l'éclairage d'ambiance du musée qui entre dans une niche meublée (en retrait, elle en reçoit moins) :
  // les spots font l'essentiel de sa lumière, et l'ombre du meuble se voit (ring.js)
  ambiance: 0.75,
};

// Spots d'une niche meublée : [{ x, y, z, cible: { x, y, z }, l, s, portee }] (l : décalage latéral sur la largeur)
// Champ `spot` d'un meuble : ses réglages (angle, penombre, intensite, avance) à la place de ceux de SPOTS
// (table Tulipe : un spot centré, large, qui éclaire tout le plateau, demande de Jordan, 15 déc.)
export function spotsNiche(n, S0 = SPOTS, r = RR) {
  if (!n.meuble) return [];
  const S = { ...S0, ...(n.meuble.spot ?? {}) };
  const d = tailleMeuble(n.meuble);
  const p = poseMeuble(n, r);
  // nombre de spots : champ `spots` du meuble (0 : aucun, la table Tulipe et le ZigLight allumé, demande de
  // Jordan, 15 déc.), sinon un par `ecart` m de largeur
  const k = n.meuble.spots ?? Math.max(1, Math.round(d.largeur / S.ecart));
  if (!k) return [];
  const ax = [Math.sin(n.a), -Math.cos(n.a)], e = [Math.cos(n.a), Math.sin(n.a)];
  const at = (s, l) => ({ x: s * ax[0] + l * e[0], z: s * ax[1] + l * e[1] });
  return Array.from({ length: k }, (_, i) => {
    const l = -n.largeur / 2 + (n.largeur * (i + 0.5)) / k;
    const s = p.s - d.profondeur * S.avance;
    const y = n.bas + n.hauteur;
    return {
      ...at(s, l), y, l, s, cible: { ...at(s, l), y: n.bas }, portee: Math.min(S.portee, y - 0.1),
      intensite: S.intensite, angle: S.angle, penombre: S.penombre,
    };
  });
}

// Cartel d'un meuble (demande de Jordan, 15 déc.) : dans la niche, devant, au coin droit (vu de face), dans la
// marge de côté, incliné sur un petit pupitre posé sur le sol de la niche (`inclinaison` en radians depuis le sol,
// `avant` : recul derrière l'ouverture, m) ; nom du meuble en anglais, designer, prix fictif, courte
// description (champ `cartel` de la pièce, rooms/today.js). D'abord sur le mur de la rotonde, à droite de la niche
export const CARTEL_NICHE = { largeur: 0.3, hauteur: 0.22, inclinaison: 0.6, avant: 0.05 };

// Pose du pupitre : milieu de sa base { x, z, y (sol de la niche) }, l et s (côté et profondeur dans la niche),
// lacet (face vers le centre de la rotonde), profondeur au sol d
export function cartelNiche(n, C = CARTEL_NICHE, r = RR) {
  const d = C.hauteur * Math.cos(C.inclinaison);
  const l = n.largeur / 2 - MARGES.cotes / 2; // au milieu de la marge de droite (sens horaire)
  const s = r + C.avant + d / 2;
  const ax = [Math.sin(n.a), -Math.cos(n.a)], e = [Math.cos(n.a), Math.sin(n.a)];
  return { x: s * ax[0] + l * e[0], z: s * ax[1] + l * e[1], y: n.bas, l, s, d, yaw: -n.a };
}

// Contenu du panneau ouvert au clic sur le cartel d'un meuble (cartel.js) : tout le texte du cartel
export function cartelMeublePanel(c) {
  return {
    image: null,
    surtitre: 'Today · pop-up store',
    titre: c.nom,
    titreItalique: false,
    lignes: [[c.designer, c.annee].filter(Boolean).join(', '), prixEuros(c.prix)].filter(Boolean),
    texte: c.description,
    blocs: [],
  };
}

// Prix en euros, à la française : espace fine insécable entre les milliers, espace insécable avant €
export function prixEuros(v) {
  return `${String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, '\u202F')}\u00A0€`;
}

// Collisions devant un meuble qui dépasse dans la rotonde : disques le long de son devant
export function meubleObstacles(ns = niches()) {
  const out = [];
  for (const n of ns.filter((x) => x.meuble)) {
    const p = poseMeuble(n);
    if (!p.depasse) continue;
    const d = tailleMeuble(n.meuble);
    const r = 0.2, sf = p.s - d.profondeur / 2 + r;
    const e = [Math.cos(n.a), Math.sin(n.a)], ax = [Math.sin(n.a), -Math.cos(n.a)];
    const k = Math.ceil(d.largeur / 0.2);
    for (let i = 0; i <= k; i++) {
      const l = -d.largeur / 2 + r + ((d.largeur - 2 * r) * i) / k;
      out.push({ piece: `meuble-N${n.numero}`, x: sf * ax[0] + l * e[0], z: sf * ax[1] + l * e[1], r });
    }
  }
  return out;
}

// Demi-ouverture angulaire d'une niche dans le mur de la rotonde (côtés parallèles à son axe)
export const halfAngle = (n, r = RR) => Math.asin(n.largeur / 2 / r);
// Demi-ouverture angulaire d'un passage dans le mur de la rotonde (comme ring.js : largeur / rayon)
export const passageHalfAngle = () => DW / RR / 2;

// Distance au centre des coins du fond d'une niche (le plus loin qu'elle creuse)
export function backCornerRadius(n, r = RR) {
  const d = r + n.profondeur;
  return n.fond === 'courbe' ? d : Math.hypot(d, n.largeur / 2);
}

// Morceaux du mur de la rotonde, entre les passages : [a0, a1, y0, y1]
// (plein entre les ouvertures ; sous et au-dessus de chaque niche)
export function rotundaWallPieces(R = ROTONDE) {
  const gp = passageHalfAngle();
  const ns = niches(R);
  const pieces = [];
  for (const mur of rotundaWalls()) {
    const dans = ns.filter((n) => {
      const a = n.a < mur.a0 ? n.a + TAU : n.a;
      return a > mur.a0 && a < mur.a1;
    }).map((n) => ({ ...n, a: n.a < mur.a0 ? n.a + TAU : n.a })).sort((p, q) => p.a - q.a);
    let a = mur.a0 + gp;
    for (const n of dans) {
      const h = halfAngle(n);
      pieces.push([a, n.a - h, 0, H]);
      if (n.bas > 0) pieces.push([n.a - h, n.a + h, 0, n.bas]);
      pieces.push([n.a - h, n.a + h, n.bas + n.hauteur, H]);
      a = n.a + h;
    }
    pieces.push([a, mur.a1 - gp, 0, H]);
  }
  return pieces;
}

// Position et lacet d'un élément tourné vers le centre (un plan de lacet yaw regarde (sin yaw, cos yaw))
export function facingCenter(r, a) {
  return { ...polarToWorld(r, a), yaw: -a };
}

// Comptoir caisse au centre (13 déc., demande de Jordan) : un anneau fermé (arc de 360° ; il a été ouvert de
// 60° vers la grande niche du logo, puis fermé à sa demande), Ø 7,5 m à l'extérieur, 70 cm de profondeur,
// 1,05 m de haut. Façade sur un socle en retrait, plateau qui déborde de 3 cm des deux côtés.
// Matières d'après le plan annoté par Jordan (docs/boutique/profil-comptoir-caisse-1-10.svg, 13 déc.) :
// façade blanche (mate, aussi blanche à l'écran que les murs), plateau et plinthe en inox brossé
// (brossage le long du comptoir ; reflet de la rotonde : store.js).
export const CAISSE = {
  rayon: 3.75, profondeur: 0.7, hauteur: 1.05, arc: 360,
  plateau: { epaisseur: 0.04, debord: 0.03 },
  socle: { hauteur: 0.1, retrait: 0.06 },
  matieres: {
    facade: { couleur: '#F8F8F8', rugosite: 0.95, eclat: 0 }, // mat ; mesuré ~232/255 comme les murs (13 déc.)
    inox: { teinte: '#D5D8DB', rugosite: 0.3, brossage: 0.8 },
  },
};

// Bornes angulaires du comptoir (sens horaire, a0 < a1) : l'ouverture éventuelle est centrée sur l'axe de la
// grande niche (aussi l'origine du gabarit de la trame du comptoir)
export function caisseAngles(c = CAISSE) {
  const axe = niches().find((n) => n.signature).a;
  const demiOuverture = ((360 - c.arc) / 2) * Math.PI / 180;
  return { a0: axe + demiOuverture, a1: axe + TAU - demiOuverture, axe };
}

// Collisions : des disques serrés le long du milieu du comptoir (une ouverture éventuelle reste libre)
export function storeObstacles(c = CAISSE) {
  return [...caisseObstacles(c), ...meubleObstacles()];
}

function caisseObstacles(c) {
  const { a0, a1 } = caisseAngles(c);
  const rm = c.rayon - c.profondeur / 2;
  const r = c.profondeur / 2 + c.plateau.debord;
  const n = Math.ceil(((a1 - a0) * rm) / 0.25);
  return Array.from({ length: n + 1 }, (_, i) => ({ piece: 'caisse', ...polarToWorld(rm, a0 + ((a1 - a0) * i) / n), r }));
}

const str = (v) => typeof v === 'string' && v.trim().length > 0;

export function validateToday(d) {
  const errors = [];
  if (!str(d?.nom) || !str(d?.accroche) || !str(d?.texte) || !str(d?.inspiration)) errors.push('Today : nom, accroche, texte ou inspiration manquant');
  if (!/^#[0-9A-Fa-f]{6}$/.test(d?.couleurs?.orange ?? '')) errors.push('Today : couleur orange en #RRGGBB');
  if (d?.logo !== null && !/^today\/([a-z0-9-]+\/)*[a-z0-9-]+\.(png|webp|svg)$/.test(d?.logo ?? '')) errors.push('Today : logo = chemin today/…/<nom>.svg|png|webp ou null');
  const t = d?.trame;
  if (!t || !Number.isInteger(t.colonnes) || t.colonnes < 60 || t.colonnes > 1200 || !/^#[0-9A-Fa-f]{6}$/.test(t.couleur ?? '')
    || (t.image !== null && !/^today\/[a-z0-9-]+\.(png|jpg|webp)$/.test(t.image ?? ''))) errors.push('Today : trame = { image, colonnes (60 à 1200), couleur }');
  const tc = t?.comptoir;
  if (tc !== undefined && (!Number.isInteger(tc?.colonnes) || tc.colonnes < 60 || tc.colonnes > 2000
    || !/^today\/[a-z0-9-]+\.(png|jpg|webp)$/.test(tc.image ?? ''))) errors.push('Today : trame.comptoir = { image, colonnes (60 à 2000) }');
  const tl = tc?.logo;
  if (tl !== undefined && !(/^today\/([a-z0-9-]+\/)*[a-z0-9-]+\.svg$/.test(tl?.image ?? '') && (tl.slogan === undefined || str(tl.slogan))
    && (tl.taille === undefined || (tl.taille > 0 && tl.taille <= 3))
    && (tl.fois === undefined || (Number.isInteger(tl.fois) && tl.fois >= 1 && tl.fois <= 12))
    && (tl.marge === undefined || (tl.marge >= 0 && tl.marge < 0.4))
    && (tl.ecart === undefined || (tl.ecart >= 0 && tl.ecart < 0.3)))) {
    errors.push('Today : trame.comptoir.logo = { image (.svg), slogan, taille, ecart (m), fois (1 à 12), marge (m) }');
  }
  const tt = tc?.texte;
  if (tt !== undefined && !(str(tt?.texte) && Number.isInteger(tt.fois) && tt.fois >= 1 && tt.fois <= 12 && tt.hauteur > 0 && tt.hauteur < 1)) {
    errors.push('Today : trame.comptoir.texte = { texte, fois (1 à 12), hauteur (m) }');
  }
  const m = d?.mobilier;
  const places = niches(ROTONDE, []).filter((n) => !n.signature).length;
  const pos = (v) => typeof v === 'number' && v > 0 && v < 5;
  if (!Array.isArray(m) || m.length > places) errors.push(`Today : au plus ${places} pièces de mobilier (une par niche)`);
  else {
    m.forEach((p, i) => {
      if (!str(p?.nom) || !/^today\/mobilier\/[a-z0-9-]+\.glb$/.test(p?.modele ?? '')) errors.push(`Today : pièce ${i}, nom ou modèle`);
      if (!Number.isInteger(p?.niche) || p.niche < 1 || p.niche > places) errors.push(`Today : pièce ${i}, niche de 1 à ${places}`);
      else if (m.findIndex((q) => q?.niche === p.niche) !== i) errors.push(`Today : pièce ${i}, la niche N${p.niche} est déjà prise`);
      if (p?.echelle !== undefined && !(p.echelle >= 0.2 && p.echelle <= 5)) errors.push(`Today : pièce ${i}, echelle de 0,2 à 5`);
      const dims = p?.dimensions;
      if (p?.spots !== undefined && !(Number.isInteger(p.spots) && p.spots >= 0 && p.spots <= 6)) errors.push(`Today : pièce ${i}, spots de 0 à 6`);
      const l = p?.lumiere;
      if (l !== undefined && !(str(l?.materiau) && pos(l?.intensite) && pos(l?.portee) && (l.couleur === undefined || /^#[0-9A-Fa-f]{6}$/.test(l.couleur))
        )) errors.push(`Today : pièce ${i}, lumiere = { materiau, intensite, portee, couleur }`);
      const ca = p?.cartel;
      if (ca !== undefined && !(str(ca?.nom) && str(ca?.description) && ca.description.length <= 140 && Number.isInteger(ca.prix) && ca.prix > 0
        && (ca.designer === undefined || str(ca.designer)) && (ca.annee === undefined || Number.isInteger(ca.annee)))) {
        errors.push(`Today : pièce ${i}, cartel = { nom, designer, annee, prix (€, entier), description (140 signes au plus) }`);
      }
      if (p?.chrome !== undefined && !(Array.isArray(p.chrome) && p.chrome.every(str))) errors.push(`Today : pièce ${i}, chrome = noms de matières`);
      if (p?.orange !== undefined && !(Array.isArray(p.orange) && p.orange.every(str))) errors.push(`Today : pièce ${i}, orange = [noms de matières]`);
      if (p?.rotation !== undefined && !(typeof p.rotation === 'number' && Math.abs(p.rotation) <= 360)) errors.push(`Today : pièce ${i}, rotation de −360 à 360 degrés`);
      if (!pos(dims?.largeur) || !pos(dims?.profondeur) || !pos(dims?.hauteur)) errors.push(`Today : pièce ${i}, dimensions { largeur, profondeur, hauteur } en mètres`);
      if (p?.decalage !== undefined && !(Math.abs(p.decalage) <= 1)) errors.push(`Today : pièce ${i}, decalage de −1 à 1 m`);
      else if (pos(dims?.hauteur)) {
        const h = (tailleMeuble(p).hauteur + MARGES.haut) / 2;
        if (milieuNiche(p) + h + (p.plafond ?? 0) > ROTONDE.bas + ROTONDE.hauteur || milieuNiche(p) - h < ROTONDE.bas) errors.push(`Today : pièce ${i}, trop haute pour sa niche`);
      }
      if (p?.plafond !== undefined && !(typeof p.plafond === 'number' && p.plafond >= 0 && p.plafond <= 2)) errors.push(`Today : pièce ${i}, plafond de 0 à 2 m`);
      const sp = p?.spot;
      if (sp !== undefined && !(sp && typeof sp === 'object' && Object.entries(sp).every(([k, v]) => ['angle', 'penombre', 'intensite', 'avance'].includes(k) && typeof v === 'number' && v >= 0 && v <= 90))) {
        errors.push(`Today : pièce ${i}, spot = { angle, penombre, intensite, avance }`);
      }
    });
    if (!errors.length) {
      for (const n of niches(ROTONDE, m).filter((x) => x.meuble)) {
        const { depasse } = poseMeuble(n);
        if (depasse > DEPASSEMENT_MAX + 1e-9) errors.push(`Today : ${n.meuble.nom}, trop profond : dépasserait de ${depasse.toFixed(2)} m du mur de la rotonde`);
      }
    }
  }
  return errors;
}
