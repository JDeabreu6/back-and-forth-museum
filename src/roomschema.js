// Contrôle d'un fichier de salle (logique pure, sans DOM)
import { GAMES } from './games/index.js';
const MODES = ['galerie', 'immersif', 'mixte'];
const TYPES = ['image', 'objet'];
export const INTERACTIFS = Object.keys(GAMES);
export const MOTIFS = ['neoplastique', 'memphis'];
export const SUPPORTS = ['cadre', 'toile', 'ecran'];

const str = (v) => typeof v === 'string' && v.trim().length > 0;

function checkOeuvre(o, path, errors) {
  if (!o || typeof o !== 'object') { errors.push(`${path} manquant`); return; }
  if (!/^[a-z0-9-]+$/.test(o.id ?? '')) errors.push(`${path}.id invalide`);
  if (!TYPES.includes(o.type)) errors.push(`${path}.type doit être image ou objet`);
  if (!/^[a-z0-9-]+\/[a-z0-9-]+\.(webp|png|jpg)$/.test(o.image ?? '')) errors.push(`${path}.image invalide`);
  if (!(o.ratio > 0)) errors.push(`${path}.ratio doit être un nombre positif`);
  for (const f of ['titre', 'auteur', 'date', 'texte', 'influence']) if (!str(o[f])) errors.push(`${path}.${f} manquant`);
  if (!(o.source === null || str(o.source))) errors.push(`${path}.source : texte ou null`);
  for (const f of ['technique', 'lieu', 'tendance', 'pourquoi']) if (o[f] != null && !str(o[f])) errors.push(`${path}.${f} invalide`);
  if (o.hauteur !== undefined && !(o.hauteur > 0)) errors.push(`${path}.hauteur invalide`);
  if (o.socle !== undefined && !(o.type === 'objet' && o.socle >= 0.4 && o.socle <= 3)) errors.push(`${path}.socle : diamètre en mètres (0,4 à 3), objets seulement`);
  if (o.modele !== undefined && !(o.type === 'objet' && /^[a-z0-9-]+\/[a-z0-9-]+\.glb$/.test(o.modele))) errors.push(`${path}.modele : chemin <salle>/<nom>.glb, objets seulement`);
  if (o.echelle !== undefined && !(o.modele && o.echelle >= 0.2 && o.echelle <= 5)) errors.push(`${path}.echelle : facteur de 0,2 à 5, objets en 3D seulement`);
  if (o.support !== undefined && !SUPPORTS.includes(o.support)) errors.push(`${path}.support : cadre, toile ou ecran`);
}

export function validateRoom(room, index = []) {
  const errors = [];
  for (const f of ['id', 'titre', 'periode', 'texte', 'influence']) if (!str(room[f])) errors.push(`${f} manquant`);
  if (!Number.isInteger(room.sector) || room.sector < 1 || room.sector > 10) errors.push('sector doit être un entier de 1 à 10');
  if (index.length && index.find((r) => r.sector === room.sector)?.id !== room.id) {
    errors.push(`id ${room.id} ne correspond pas au secteur ${room.sector}`);
  }
  if (!MODES.includes(room.mode)) errors.push(`mode inconnu : ${room.mode}`);
  const c = room.cartel;
  if (!str(c?.dates) || !str(c?.lieux) || !(c?.figures?.length > 0)) errors.push('cartel incomplet (dates, lieux, figures)');
  if (!Array.isArray(room.oeuvres) || room.oeuvres.length !== 3) errors.push('il faut exactement 3 œuvres');
  (room.oeuvres ?? []).forEach((o, i) => checkOeuvre(o, `oeuvres[${i}]`, errors));
  if (room.invite) {
    if (!str(room.invite.nom) || !str(room.invite.texte)) errors.push('invite : nom et texte requis');
    checkOeuvre(room.invite.oeuvre, 'invite.oeuvre', errors);
  }
  const ids = [...(room.oeuvres ?? []), room.invite?.oeuvre].filter(Boolean).map((o) => o.id);
  if (new Set(ids).size !== ids.length) errors.push('identifiants d’œuvres en double');
  const it = room.interactif;
  if (!INTERACTIFS.includes(it?.type) || !str(it?.titre) || !str(it?.consigne)) errors.push('interactif incomplet');
  else errors.push(...GAMES[it.type].validate(it));
  if (room.mode !== 'galerie' && !MOTIFS.includes(room.immersif?.motif)) errors.push('mode immersif : motif inconnu');
  return errors;
}

export function pendingSources(room) {
  return [...room.oeuvres, room.invite?.oeuvre].filter((o) => o && o.source === null).map((o) => o.id);
}
