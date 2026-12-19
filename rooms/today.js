// Boutique Today (pop-up store de la rotonde). Identité conçue par Jordan : logo et couleurs de sa charte
// (assets/today/colors.txt, 12 déc.) ; les textes et les noms de pièces restent provisoires.
export default {
  nom: 'Today',
  accroche: 'Mobilier et objets pour la maison',
  texte: 'Today est une marque fictive de mobilier et d’objets pour la maison. Après dix salles d’histoire, elle est la réponse du musée à la question « et maintenant ? » : une vraie boutique, où l’on circule entre les meubles, les luminaires et les objets du quotidien.',
  inspiration: 'Sa charte s’inspire du Pop art (salle 5) : celui de Richard Hamilton et du design pop britannique et italien des années 1960, qui faisaient entrer la couleur et l’humour dans la maison. Les points de trame y sont un accent, pas un système.',
  couleurs: { orange: '#E5611B', rose: '#FF8FB8', bleu: '#2B4BDB' },
  logo: 'today/logo/logo-orange-slogan-orange.svg',
  // points du sol et des murs : image en gris d'après le gabarit (null = motif d'essai), nombre de points
  // sur le tour de la rotonde (plus = plus petits), couleur
  trame: { image: 'today/trame-sol-murs.png', colonnes: 480, couleur: '#E5611B',
    // façade du comptoir caisse (gabarit docs/boutique/gabarit-trame-comptoir-1-10.svg) : points sur le tour ;
    // défilement comme un bandeau animé, en mètres par seconde le long de la façade (+ : sens horaire vu de
    // dessus, − : l'autre sens, 0 : immobile)
    // logo Today en boucle par-dessus les points (retiré à la demande de Jordan, 15 déc.) : pour le remettre,
    // ajouter logo: { image: 'today/logo/logo-noir.svg', hauteur: 0.5, espace: 1.5 } (mètres)
    // logo Today noir par-dessus les points, `fois` fois sur le tour, qui tourne avec eux ; « store » en gras
    // (Inter Bold) sous le logo, centré sous le y, `taille` × celle du slogan, à `ecart` m du logo ;
    // l'ensemble aussi haut que la façade moins `marge` (m) en haut et en bas
    // (demande de Jordan, 15 déc. ; avant : « Today’s Pop Up Store » en texte, champ `texte`)
    comptoir: { image: 'today/trame-comptoir.png', colonnes: 512, defilement: 0.5,
      logo: { image: 'today/logo/logo-noir-slogan-noir.svg', slogan: 'store', taille: 2.4, ecart: 0.03, fois: 4, marge: 0.05 } } },
  // Cartel de chaque meuble, au coin droit de sa niche (demande de Jordan, 15 déc.) : nom en anglais, designer
  // et année s'il y en a un, prix fictif en euros, courte description en français (140 signes au plus)
  // Mobilier dans les niches N1 à N6 (numérotées dans le sens horaire depuis le nord, comme le plan
  // docs/boutique/plan-rotonde-1-50.svg). Modèles 3D de Jordan, exportés en .glb Draco (face avant vers +Z).
  // dimensions : emprise du modèle en mètres (largeur, profondeur, hauteur) ; la niche prend cette taille plus
  // des marges (MARGES dans src/store-layout.js).
  mobilier: [
    // Un meuble par niche (demande de Jordan, 15 déc.) ; exports web de Jordan (dossier exports/ de chaque
    // meuble) repris tels quels, sauf le canapé et le Ball, dont la trame a été cuite dans la texture.
    // Mur entre les salles 5 et 8 : lampe, canapé, méridienne, lampe
    { nom: 'Lampe Champignon',
      cartel: { nom: 'Toadstool Lamp', prix: 290, description: 'Lampe de table en métal laqué orange. Son dôme diffuse une lumière douce, vers le bas.' }, modele: 'today/mobilier/lampe-champignon.glb', niche: 1,
      dimensions: { largeur: 0.25, profondeur: 0.25, hauteur: 0.338 } },
    // Ron Arad pour Moroso, 2000 ; tissu dans l'orange de la trame des murs (#E5611B), imprimé de la trame de
    // Jordan (points blanc cassé), cuit dans la texture du .glb
    { nom: 'Canapé Victoria and Albert',
      cartel: { nom: 'Victoria and Albert Sofa', designer: 'Ron Arad', annee: 1989, prix: 12400, description: 'Un canapé tout en courbes, comme une vague figée. Mousse moulée et tissu à la trame Today.' }, modele: 'today/mobilier/canape-victoria-and-albert.glb', niche: 2,
      dimensions: { largeur: 2.504, profondeur: 1.086, hauteur: 1.084 } },
    // Geoffrey Harcourt pour Artifort, 1973 ; laine dans l'orange de la trame (#E5611B), roulettes chromées
    // (MeridienneCleopatra_v010.blend) ; à côté du canapé
    { nom: 'Méridienne Cleopatra',
      cartel: { nom: 'Cleopatra Daybed', designer: 'Geoffrey Harcourt', annee: 1973, prix: 4850, description: 'Méridienne sculpturale sur roulettes chromées. Une ligne continue, de l’assise au dossier.' }, modele: 'today/mobilier/meridienne-cleopatra.glb', niche: 3,
      dimensions: { largeur: 2.044, profondeur: 0.858, hauteur: 0.711 } },
    { nom: 'Lampe Macaron',
      cartel: { nom: 'Macaron Lamp', prix: 340, description: 'Lampe de table en verre opalin, deux coussins empilés sur un pied chromé. Gourmande et lumineuse.' }, modele: 'today/mobilier/lampe-macaron.glb', niche: 4,
      dimensions: { largeur: 0.25, profondeur: 0.25, hauteur: 0.321 } },
    // Petit mur, entre les salles 8 et 10.
    // Pierre Paulin pour Artifort, 1960 ; velours orange (#E5611B), socle noir (fauteuilmushroom_v008.blend) ;
    // niche abaissée de 20 cm (demande de Jordan, 15 déc.)
    { nom: 'Fauteuil Mushroom',
      cartel: { nom: 'Mushroom Chair', designer: 'Pierre Paulin', annee: 1960, prix: 3950, description: 'Fauteuil bas et enveloppant, en jersey tendu. On s’y enfonce comme dans un champignon.' }, modele: 'today/mobilier/fauteuil-mushroom.glb', niche: 5, decalage: -0.2,
      dimensions: { largeur: 0.886, profondeur: 0.76, hauteur: 0.67 } },
    // Eero Aarnio, 1963 ; coque en fibre de verre blanche, intérieur orange (#E5611B) imprimé de la trame de
    // Jordan, cuit dans la texture du .glb (FauteuilBall_v008.blend) ; niche remontée de 20 cm (demande de Jordan)
    { nom: 'Fauteuil Ball',
      cartel: { nom: 'Ball Chair', designer: 'Eero Aarnio', annee: 1963, prix: 8900, description: 'Une sphère en fibre de verre qui coupe du bruit : une pièce dans la pièce, pour lire ou rêver.' }, modele: 'today/mobilier/fauteuil-ball.glb', niche: 6, decalage: 0.2,
      dimensions: { largeur: 1.05, profondeur: 0.992, hauteur: 1.239 } },
    // Mur entre les salles 10 et 2 : lampadaire, pouf et chaise Antony côte à côte (demande de Jordan), table.
    // `orange` : matières repeintes dans l'orange de la charte (les matières orange le sont toutes : store.js) ;
    // le tube du ZigLight, framboise à l'origine, passe en orange (demande de Jordan, 15 déc.)
    // allumé : le globe éclaire sa niche (`lumiere`), pas de spot (demande de Jordan, 15 déc.)
    { nom: 'Lampadaire ZigLight',
      cartel: { nom: 'ZigLight Floor Lamp', prix: 1290, description: 'Lampadaire en tube laqué qui ondule sur 1,55 m, coiffé d’un globe opalin.' }, modele: 'today/mobilier/lampadaire-ziglight.glb', niche: 7, spots: 0,
      lumiere: { materiau: 'MAT_ZigLight_Globe_Web', couleur: '#FFDDB0', intensite: 0.3, portee: 2.2 },
      orange: ['MAT_ZigLight_Laque_Web'], dimensions: { largeur: 0.24, profondeur: 0.24, hauteur: 1.548 } },
    // chaise longue en profilé alu, 1,30 m de long : posée de profil (quart de tour), sinon trop profonde ;
    // niche abaissée de 30 cm (demande de Jordan, 15 déc.)
    { nom: 'Chaise longue Fold',
      cartel: { nom: 'Fold Lounger', prix: 2150, description: 'Chaise longue en profilé d’aluminium plié, avec deux coussins orange. Du bout du dossier à l’assise, un seul trait.' }, modele: 'today/mobilier/pouf.glb', niche: 8, rotation: 90, decalage: -0.3,
      dimensions: { largeur: 0.702, profondeur: 1.303, hauteur: 0.687 } },
    // posée de trois-quarts, tournée vers le pouf (demande de Jordan, 15 déc.)
    { nom: 'Chaise Antony',
      cartel: { nom: 'Antony Chair', designer: 'Jean Prouvé', annee: 1954, prix: 6700, description: 'Coque en contreplaqué moulé sur une structure en acier. Pensée pour la cité universitaire d’Antony.' }, modele: 'today/mobilier/chaise-antony.glb', niche: 9, rotation: -35,
      dimensions: { largeur: 0.656, profondeur: 0.816, hauteur: 0.861 } },
    // plateau Ø 1,20 m à 72 cm, orange, trame de Jordan en points blancs (texture recolorée, 15 déc. : marbre
    // blanc et points noirs à l'origine, puis points orange) ; niche abaissée de 70 cm (30 puis 40), plafond
    // relevé de 40 cm ; un spot centré au-dessus de la table, assez large pour éclairer tout le plateau
    // (Ø 1,56 m une fois agrandi, à 0,9 m sous le plafond : 41° de pleine lumière) (demandes de Jordan, 15 déc.)
    // (`orange` : sans le reflet de la pièce, qui pâlissait les points sur le marbre brillant)
    { nom: 'Table Tulipe',
      cartel: { nom: 'Tulip Table', designer: 'Eero Saarinen', annee: 1956, prix: 4200, description: 'Un seul pied évasé, pour en finir avec « la forêt de pieds » sous les tables. Plateau à la trame Today.' }, modele: 'today/mobilier/table-tulipe.glb', niche: 10, decalage: -0.7, plafond: 0.4,
      spots: 1, spot: { avance: 0, angle: 55, penombre: 0.25, intensite: 1.5 },
      orange: ['MAT_TableTulipe_Marbre_Web'], dimensions: { largeur: 1.199, profondeur: 1.199, hauteur: 0.72 } },
  ],
};
