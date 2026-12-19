// Plan du hall (secteur 0) : pose d'arrivée, comptoir d'accueil, panneau du projet (logique pure, sans Three.js)
import { CONFIG } from './config.js';
import { sectorCenter, polarToWorld } from './geometry.js';

const A = sectorCenter(0); // le hall est au sud (180°)

// Arrivée : dos au mur extérieur, face au mur intérieur, la porte de la salle 1 visible à gauche (capture de Jordan, 10 déc.)
export const ARRIVEE = { ...polarToWorld(CONFIG.outerRadius - 0.6, A), yaw: 0.07, pitch: 0.03 };

// Comptoir d'accueil : lattes de bois, plateau en marbre noir, façade vers l'entrée.
// Arrondi, concentrique au mur intérieur (demande de Jordan, 10 déc.) : r = rayon du milieu, longueur mesurée sur ce rayon
export const COMPTOIR = { a: A, r: CONFIG.innerRadius + 1.8, longueur: 3.4, profondeur: 0.7, hauteur: 1.1, plateau: 0.05 };

// « WELCOME » en lettres de bois noir sur les lattes de la façade
export const WELCOME = { mot: 'WELCOME', capitale: 0.255, relief: 0.02, y: 0.47 }; // +30 % le 10 déc., encore +30 % le 11 déc. (demandes de Jordan), même centre sur la façade

// Bornes angulaires du comptoir (angle de plan)
export function comptoirAngles(c = COMPTOIR) {
  const demi = c.longueur / 2 / c.r;
  return [c.a - demi, c.a + demi];
}

// Point de l'arc de rayon r, à la distance o (mètres, mesurée sur l'arc) à droite du milieu, vu depuis l'entrée
// (vu de l'extérieur, la droite est le sens des angles décroissants)
export function surArc(r, o, c = COMPTOIR) {
  const a = c.a - o / r;
  return { ...polarToWorld(r, a), a };
}

// Le comptoir regarde vers l'extérieur (un plan de lacet yaw regarde (sin yaw, cos yaw))
export function comptoirPose(c = COMPTOIR) {
  return { ...polarToWorld(c.r, c.a), yaw: Math.PI - c.a };
}

export function hallObstacles(c = COMPTOIR) {
  const n = Math.ceil(c.longueur / 0.75);
  const pas = c.longueur / n;
  return Array.from({ length: n }, (_, i) => {
    const { x, z } = surArc(c.r, -c.longueur / 2 + pas * (i + 0.5), c);
    return { piece: 'comptoir', x, z, r: 0.5 };
  });
}

// Texte de présentation de l'exposition : sur le mur de gauche, à côté de la porte de la salle 1, là où
// commence le parcours (à relire par Jordan). Emplacement 'radial-out-outer' du hall (voir layout.js)
export const PRESENTATION = {
  surtitre: 'Exposition',
  titre: 'Rétrospective des mouvements',
  texte: 'De l’Art nouveau à aujourd’hui, ce musée parcourt plus de cent trente ans d’affiches, d’objets, de lettres et d’images. Chaque salle présente un mouvement : ce qu’il voulait changer, les œuvres qui l’ont rendu célèbre et ce qu’il a laissé au design qui a suivi. Les mouvements se répondent : l’un réagit contre le précédent, un autre reprend une idée oubliée. À la fin du parcours, la salle Aujourd’hui montre que le design actuel est fait de tous ceux qui l’ont précédé.',
  blocs: [
    { label: 'Parcours', texte: 'Dix salles dans l’ordre chronologique : commence par la porte voisine (salle 1, Art nouveau) et suis le sens horaire. Le nom de la salle suivante est écrit au-dessus de chaque porte.' },
    { label: 'Visite', texte: 'Clique sur une œuvre pour lire son cartel. Chaque salle a son jeu. Au centre, la rotonde accueille le pop-up store Today.' },
  ],
};

// Nom du musée en grand lettrage sur le mur intérieur, derrière le comptoir (demande de Jordan, 10 déc.),
// sous-titre en dessous, décalé vers la droite : « from Art » sous la fin du nom, puis ramené de 30 % vers le centre
// (`decalage` : part du décalage gardée ; nom changé le 11 déc.)
export const TITRE_MUR = {
  texte: 'BACK & FORTH Museum', sousTitre: 'from Art Nouveau to Today', sousLeNom: 'from Art', decalage: 0.7,
  largeur: 6.2, hauteur: 1.15, y: 2.55,
};

// Infos du projet, en petit, sur le mur radial de droite (entre le hall et la salle 10, porte fermée) :
// une grille à deux colonnes (intitulé / valeur) séparée par des filets, à hauteur des yeux
export const PROJET = {
  entete: 'À propos du projet',
  lignes: [
    ['Classe', 'B3 DGN'],
    ['Cours', 'Culture Graphique et Tendance'],
    ['Année', '2026–2027'],
    ['Projet de', 'Jordan De Abreu'],
  ],
  largeur: 1.8,
  hauteur: 1.05,
  y: 1.6, // centre du panneau
};

export function projetPose(cfg = CONFIG) {
  const ang = sectorCenter(cfg.sectorCount - 1) + cfg.sectorAngle / 2; // mur entre la salle 10 et le hall
  const p = polarToWorld((cfg.innerRadius + cfg.outerRadius) / 2, ang);
  const nx = Math.cos(ang), nz = Math.sin(ang); // vers le secteur suivant : le hall
  const off = cfg.wallThickness / 2 + 0.006;
  return { x: p.x + nx * off, y: PROJET.y, z: p.z + nz * off, nx, nz, yaw: Math.atan2(nx, nz) };
}
