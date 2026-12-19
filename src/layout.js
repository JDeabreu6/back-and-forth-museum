// Emplacements d'une salle et accrochage (logique pure, sans Three.js)
import { CONFIG } from './config.js';
import { sectorCenter, polarToWorld } from './geometry.js';

const {
  innerRadius: RI, outerRadius: RO, wallThickness: WT, doorWidth: DW,
  sectorAngle: SA, sectorCount: N, passageSectors,
} = CONFIG;
const MID = (RI + RO) / 2;

export const ART = {
  maxHeight: 2.4, minCenter: 1.75, floorGap: 0.7,
  cartelW: 0.26, cartelH: 0.36, cartelGap: 0.08, // plaque de verre (cartel imprimé en noir dessus)
  plinthH: 0.9, plinthW: 0.7, plinthInset: 1.6, plinthClearance: 0.5,
};

// Socle rond et bas des objets (chaises : 20 cm, demande de Jordan, 10 déc.). Diamètre : champ « socle »
// de l'objet (mètres), sinon assez large pour que la photo, qui tourne vers le visiteur, ne touche pas
// le cartel posé incliné sur le bord avant du socle.
export const SOCLE = { h: 0.2, cartelInclinaison: 0.6, cartelMarge: 0.03, passage: 0.3 };
export function socleOf(o) {
  const demi = ((o.hauteur ?? 1.1) * o.ratio) / 2;
  const profondeurCartel = ART.cartelH * Math.cos(SOCLE.cartelInclinaison);
  const d = o.socle ?? Math.ceil((demi + profondeurCartel + 2 * SOCLE.cartelMarge) * 20) / 10;
  const r = d / 2;
  return { d, h: SOCLE.h, cartelR: r - SOCLE.cartelMarge - profondeurCartel / 2, obstacle: r + SOCLE.passage };
}

// Recul nécessaire pour qu'un panneau plat de cette largeur ne traverse pas un mur concave
export function wallOffset(width, radius) {
  return (width * width) / (8 * radius) + 0.02;
}

export function fitArtwork(ratio, maxW, maxH) {
  const w = Math.min(maxW, maxH * ratio);
  return { w, h: w / ratio };
}

// Encadrements (mètres) : baguette (border), passe-partout (mat), profondeur (depth)
export const FRAMES = {
  cadre: { border: 0.035, mat: 0.1, depth: 0.04 }, // affiche, dessin, photo : baguette noire et passe-partout blanc
  toile: { border: 0.05, mat: 0, depth: 0.06 }, // peinture : caisse américaine en bois, sans verre
  ecran: { border: 0.025, mat: 0, depth: 0.05 }, // œuvre numérique : écran à bord fin
};

// Support d'une œuvre accrochée : explicite (`support`), sinon d'après la technique
export function supportOf(o) {
  if (o.support) return o.support;
  if (/huile|acrylique|sur toile/i.test(o.technique ?? '')) return 'toile';
  return 'cadre';
}

// Œuvre (encadrée : pad = baguette + passe-partout) + cartel à sa droite, aligné sur le bas du cadre,
// l'ensemble centré sur l'emplacement
export function hangLayout(ratio, maxW, maxH, pad = 0) {
  const side = ART.cartelGap + ART.cartelW;
  const { w, h } = fitArtwork(ratio, maxW - side - 2 * pad, Math.min(maxH, ART.maxHeight) - 2 * pad);
  const y = Math.max(ART.minCenter, h / 2 + pad + ART.floorGap);
  const x = -side / 2;
  return {
    w, h, x, y, total: w + 2 * pad + side,
    cartel: { x: x + w / 2 + pad + ART.cartelGap + ART.cartelW / 2, y: y - h / 2 - pad + ART.cartelH / 2 },
  };
}

export const SLOTS = ['outer-1', 'outer-2', 'outer-3', 'inner-in', 'inner-out', 'radial-out-outer', 'radial-out-inner', 'radial-out-full'];

export function slot(sector, name) {
  const c = sectorCenter(sector);
  const a0 = c - SA / 2;
  const a1 = c + SA / 2;
  const gap = passageSectors.includes(sector) ? DW / RI : 0;
  const innerHalf = (SA / 2 - gap / 2) * RI;
  const radialPiece = MID - DW / 2 - RI;
  switch (name) {
    case 'outer-1': return { wall: 'outer', a: c - 0.3 * SA, maxW: 3.0, maxH: 2.4 };
    case 'outer-2': return { wall: 'outer', a: c, maxW: 3.0, maxH: 2.4 };
    case 'outer-3': return { wall: 'outer', a: c + 0.3 * SA, maxW: 3.0, maxH: 2.4 };
    case 'inner-in': return { wall: 'inner', a: (a0 + c - gap / 2) / 2, maxW: innerHalf - 0.4, maxH: 2.6 };
    case 'inner-out': return { wall: 'inner', a: (c + gap / 2 + a1) / 2, maxW: innerHalf - 0.4, maxH: 2.6 };
    case 'radial-out-outer': return { wall: 'radial', a: a1, along: RO - radialPiece / 2, maxW: radialPiece - 0.4, maxH: 2.6 };
    case 'radial-out-inner': return { wall: 'radial', a: a1, along: RI + radialPiece / 2, maxW: radialPiece - 0.4, maxH: 2.6 };
    // mur du fond plein (sans porte, voir CONFIG.closedDoors) : au milieu, une colonne de texte
    case 'radial-out-full': return { wall: 'radial', a: a1, along: MID, maxW: 3.2, maxH: 2.6 };
    default: throw new Error(`emplacement inconnu : ${name}`);
  }
}

// Position et orientation d'un panneau de largeur donnée posé sur un emplacement
export function placeOnSlot(s, width) {
  if (s.wall === 'outer') return { ...polarToWorld(RO - wallOffset(width, RO), s.a), yaw: -s.a };
  if (s.wall === 'inner') return { ...polarToWorld(RI + 0.02, s.a), yaw: Math.PI - s.a };
  const p = polarToWorld(s.along, s.a);
  const d = WT / 2 + 0.02;
  return { x: p.x - d * Math.cos(s.a), z: p.z - d * Math.sin(s.a), yaw: Math.atan2(-Math.cos(s.a), -Math.sin(s.a)) };
}

// Socle d'un objet, devant le mur extérieur
export function objectPose(s) {
  const p = polarToWorld(RO - ART.plinthInset, s.a);
  return { ...p, yaw: -s.a, obstacle: { x: p.x, z: p.z, r: ART.plinthClearance } };
}

// Emplacements des œuvres accrochées au mur extérieur, selon leur nombre : 3 → outer-1..3 ;
// moins (salle avec un objet au centre) → réparties de façon régulière (demande de Jordan, 10 déc.)
const REPARTITION = { 1: [0], 2: [-0.15, 0.15], 3: [-0.3, 0, 0.3] };
export function outerSlots(sector, n) {
  const pos = REPARTITION[n];
  if (!pos) throw new Error(`${n} œuvres au mur : 1 à 3`);
  const c = sectorCenter(sector);
  return pos.map((k) => ({ wall: 'outer', a: c + k * SA, maxW: 3.0, maxH: 2.4 }));
}

// Socle d'un objet au centre de la salle (milieu du couloir), cartel tourné vers la porte d'entrée
// (on arrive par la salle précédente, dans le sens horaire) ; plusieurs objets s'alignent le long du couloir
export function centerObjectPose(sector, i = 0, n = 1, r = ART.plinthClearance) {
  const c = sectorCenter(sector);
  const a = c + ((i - (n - 1) / 2) * 2.2) / MID;
  const p = polarToWorld(MID, a);
  return { ...p, yaw: Math.atan2(-Math.cos(a), -Math.sin(a)), obstacle: { x: p.x, z: p.z, r } };
}

// Texte du mouvement et jeu (demande de Jordan, 10 déc.) : le jeu au mur intérieur côté entrée, le texte
// côté sortie ; dans une salle sans porte de sortie (la dernière), le texte va sur le mur du fond.
export function textAndGameSlots(sector) {
  if (CONFIG.closedDoors.includes(sector)) return { texte: 'radial-out-full', jeu: 'inner-out' };
  return { texte: 'inner-out', jeu: 'inner-in' };
}

// Œuvres au mur extérieur : les tableaux de la salle ; si un objet laisse une place libre, l'œuvre de
// l'invité la prend, côté sortie, près de son texte (3 cadres au mur, demande de Jordan, 10 déc.).
// Rend { mur: [œuvres dans l'ordre horaire], inviteAuMur }.
export function wallPlan(room) {
  const mur = room.oeuvres.filter((o) => o.type !== 'objet');
  const inviteAuMur = Boolean(room.invite) && mur.length < 3 && room.invite.oeuvre.type !== 'objet';
  return { mur: inviteAuMur ? [...mur, room.invite.oeuvre] : mur, inviteAuMur };
}

export function sectorDistance(a, b) {
  const d = Math.abs(a - b) % N;
  return Math.min(d, N - d);
}

// Salles qu'on peut voir depuis le secteur `current` (−1 : la rotonde). Les portes sont au milieu des
// murs radiaux : par deux portes alignées on voit jusqu'à deux salles plus loin (par trois, plus rien).
// La rotonde est vide : on y voit chaque salle à passage, et par ses portes ses deux voisines ;
// depuis une salle à passage, on voit à travers la rotonde les autres salles à passage.
export function roomsVisible(current, sectors) {
  const near = (k, d) => (c) => sectorDistance(c, k) <= d;
  const seen = (k) => {
    if (current < 0) return passageSectors.some((p) => near(p, 1)(k));
    if (sectorDistance(current, k) <= 2) return true;
    return passageSectors.includes(current) && passageSectors.includes(k);
  };
  return sectors.filter(seen);
}

// Salles à préparer en avance (la marge) : celles qu'on voit d'ici et depuis chaque lieu où l'on
// peut entrer au prochain pas (secteurs voisins, rotonde depuis une salle à passage), les plus
// proches d'abord, pour qu'elles soient prêtes avant d'entrer dans le champ de vision.
export function roomsToPrepare(current, sectors) {
  const next = current < 0 ? [...passageSectors] : [current - 1, current + 1].map((k) => (k + N) % N);
  if (passageSectors.includes(current)) next.push(-1);
  const all = new Set([current, ...next].flatMap((c) => roomsVisible(c, sectors)));
  const dist = (k) => (current < 0 ? Math.min(...passageSectors.map((p) => sectorDistance(p, k))) : sectorDistance(current, k));
  return [...all].sort((a, b) => dist(a) - dist(b));
}

