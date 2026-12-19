// Contenus affichés (panneau du cartel, murs de texte). Logique pure.

// Espaces insécables de la typographie française
export function typo(s) {
  return String(s ?? '').replace(/ ([:;?!»])/g, ' $1').replace(/« /g, '« ');
}

export function oeuvrePanel(o, image) {
  return {
    image,
    surtitre: o.type === 'objet' ? 'Objet' : 'Œuvre',
    titre: o.titre,
    titreItalique: true,
    lignes: [o.auteur, [o.date, o.technique].filter(Boolean).join(' · '), o.lieu].filter(Boolean),
    texte: o.texte,
    blocs: [
      // salle Aujourd'hui : la tendance que l'œuvre traduit et la raison de sa présence (demande de Jordan, 10 déc.)
      ...(o.tendance ? [{ label: 'Tendance', texte: o.tendance }] : []),
      ...(o.pourquoi ? [{ label: 'Pourquoi ici', texte: o.pourquoi }] : []),
      { label: 'Influence', texte: o.influence },
    ],
    source: `Source de l’image : ${o.source ?? 'à compléter'}`,
  };
}

export function roomWallText(room) {
  const blocs = [
    { label: 'Repères', texte: `${room.cartel.dates} · ${room.cartel.lieux}` },
    { label: 'Figures', texte: room.cartel.figures.join(', ') },
    { label: 'Influence', texte: room.influence },
  ];
  if (room.mode !== 'galerie' && room.immersif?.legende) blocs.push({ label: 'Décor', texte: room.immersif.legende });
  return { surtitre: `Salle ${room.sector} · ${room.periode}`, titre: room.titre, texte: room.texte, blocs };
}

export function guestWallText(room) {
  const { nom, periode, texte } = room.invite;
  return { surtitre: periode ? `Invité · ${periode}` : 'Invité', titre: nom, texte, blocs: [] };
}
