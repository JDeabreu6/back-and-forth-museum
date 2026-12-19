// Trame de points de la rotonde, continue du sol aux murs (logique pure, sans Three.js).
// La rotonde est dépliée à plat (gabarit docs/boutique/gabarit-trame-sol-murs-1-50.svg) : le sol est le disque
// central, le mur est rabattu autour ; un point du mur à la hauteur h est à (12 + h) m du centre.
// Les points sont rangés en colonnes (rayons du sol, verticales du mur) et en rangs (cercles). Au sol, l'écart
// entre deux rangs diminue avec le rayon comme l'écart entre deux colonnes : les points restent ronds.
import { CONFIG } from './config.js';

const { rotundaRadius: RR, wallHeight: H } = CONFIG;
export const COTE = 2 * (RR + H); // côté de l'image dépliée, en mètres (34 m)

export const pasTrame = (colonnes) => (2 * Math.PI) / colonnes;

// Centre du point (colonne i, rang j) : rangs j ≥ 0 sur le mur, j < 0 au sol. { a, r, h, R } : angle de plan,
// rayon au sol, hauteur sur le mur, distance au centre dans l'image dépliée
export function centrePoint(i, j, colonnes) {
  const pas = pasTrame(colonnes);
  const a = (i + 0.5) * pas;
  const v = (j + 0.5) * pas;
  if (v >= 0) return { a, r: RR, h: v * RR, R: RR + v * RR };
  const r = RR * Math.exp(v);
  return { a, r, h: 0, R: r };
}

// Position dans l'image dépliée (0 à 1, origine en haut à gauche, nord en haut)
export const dansImage = (R, a) => ({ x: 0.5 + (R * Math.sin(a)) / COTE, y: 0.5 - (R * Math.cos(a)) / COTE });

// Motif d'essai, en attendant le dessin de Jordan : densité (0 à 1) la plus forte au pied du mur, qui se perd
// vers le centre et vers le plafond, en trois vagues ; presque rien devant le logo (axe donné)
export function densiteEssai(R, a, axeLogo) {
  const t = Math.max(0, 1 - Math.abs(R - RR) / (R < RR ? 7 : 4.6));
  return t * t * (3 - 2 * t) * (0.5 - 0.46 * Math.cos(3 * (a - axeLogo)));
}
