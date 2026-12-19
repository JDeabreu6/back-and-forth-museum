// Boutique Today dans la rotonde. La rotonde a été vidée (demande de Jordan, 12 déc.) : il ne reste que
// le logo, imprimé au fond de la grande niche du mur signature. Les murs, les niches et le sol sont
// construits par ring.js d'après store-layout.js.
import * as THREE from 'three';
import { CONFIG } from './config.js';
import { ROTONDE, LOGO, CAISSE, LUMINAIRE, niches, poseMeuble, spotsNiche, SPOTS, storeObstacles, caisseAngles, CARTEL_NICHE, cartelNiche, prixEuros, cartelMeublePanel } from './store-layout.js';
import { loadModel } from './model.js';
import { assetUrl, plaqueVerre } from './artwork.js';
import { makeTexture, prixCanvas } from './canvas.js';
import { chargerTrame, chargerTrameComptoir, avecTrameComptoir, logoComptoir } from './trame.js';

const RR = CONFIG.rotundaRadius;
// Le slogan du logo est du texte en Inter 18pt Italic : une image SVG ne peut pas charger de police,
// alors on dessine les tracés du SVG, puis le slogan avec la police chargée par la page
const POLICE = { nom: 'Inter Today', fichier: 'assets/today/typo/Inter/static/Inter_18pt-Italic.ttf' };

// Règles de style du SVG d'Illustrator : « .cls-1, .cls-2 { fill: #e5611b; } » → { 'cls-1': { fill } }
function svgClasses(css) {
  const out = {};
  for (const [, sel, body] of css.matchAll(/([^{}]+)\{([^}]*)\}/g)) {
    const props = Object.fromEntries([...body.matchAll(/([\w-]+)\s*:\s*([^;]+)/g)].map(([, k, v]) => [k, v.trim()]));
    for (const s of sel.split(',')) {
      const k = s.trim().replace(/^\./, '');
      out[k] = { ...out[k], ...props };
    }
  }
  return out;
}

// Logo rastérisé dans un canevas de `largeur` px (fond transparent), ou null s'il manque
// Texte en noir sur fond transparent, en Inter Bold (police de la charte), ajusté à sa largeur : pour le
// bandeau du comptoir (trame.js lit la transparence)
const GRAS = { nom: 'Inter Today Bold', fichier: 'assets/today/typo/Inter/static/Inter_18pt-Bold.ttf' };
export async function texteCanvas(texte, hauteur = 256) {
  await chargerGras();
  const taille = Math.round(hauteur * 0.78);
  const mesure = document.createElement('canvas').getContext('2d');
  mesure.font = `700 ${taille}px "${GRAS.nom}", sans-serif`;
  const c = document.createElement('canvas');
  c.width = Math.ceil(mesure.measureText(texte).width + taille * 0.1);
  c.height = hauteur;
  const g = c.getContext('2d');
  g.font = mesure.font;
  g.fillStyle = '#000000';
  g.textBaseline = 'middle';
  g.fillText(texte, taille * 0.05, hauteur * 0.52);
  return c;
}

async function chargerGras() {
  try {
    document.fonts.add(await new FontFace(GRAS.nom, `url(${GRAS.fichier})`, { weight: '700' }).load());
  } catch {
    console.warn('Police introuvable :', GRAS.fichier);
  }
}

// Logo du comptoir (demandes de Jordan, 15 déc.) : le logo sans son slogan et, dessous, `slogan` (« store ») en
// Inter Bold droit, `taille` × la taille du slogan du SVG, centré sous la dernière lettre (le y ; d'abord entre
// le a et le y), à `ecart` m sous le logo quand l'ensemble mesure `hauteur` m. Canevas recadré sur l'encre :
// trame.js le centre sur la façade, les marges en haut et en bas sont donc égales.
export async function logoStoreCanvas(path, { slogan, taille = 1, ecart, hauteur }, largeur = 4096) {
  const logo = await logoCanvas(path, largeur, { sansTexte: true });
  if (!logo) return null;
  await chargerGras();
  const src = await (await fetch(assetUrl(path))).text();
  const boite = document.createElement('div');
  boite.style.cssText = 'position:absolute;left:-9999px;top:0';
  boite.innerHTML = src;
  document.body.appendChild(boite);
  const svg = boite.querySelector('svg');
  const vw = Number(svg.getAttribute('viewBox').split(/[\s,]+/)[2]);
  const lettres = [...svg.querySelectorAll('path')].map((p) => p.getBBox()).sort((a, b) => a.x - b.x);
  const t = svg.querySelector('text');
  const fs = parseFloat(getComputedStyle(t).fontSize) || 32;
  boite.remove();
  const k = largeur / vw;
  const der = lettres.at(-1);
  const centre = (der.x + der.width / 2) * k;
  const haut = Math.min(...lettres.map((b) => b.y)) * k;
  const bas = Math.max(...lettres.map((b) => b.y + b.height)) * k;
  const g0 = logo.getContext('2d');
  g0.font = `700 ${fs * k * taille}px "${GRAS.nom}"`;
  const m = g0.measureText(slogan);
  const hl = bas - haut, hs = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
  const r = ecart / hauteur;
  const espace = (r * (hl + hs)) / (1 - r);
  // le mot peut dépasser du logo à droite (sous le y) : le canevas s'élargit d'autant
  const gauche = Math.min(0, centre - m.width / 2), droite = Math.max(largeur, centre + m.width / 2);
  const c = document.createElement('canvas');
  c.width = Math.ceil(droite - gauche);
  c.height = Math.ceil(hl + espace + hs);
  const g = c.getContext('2d');
  g.translate(-gauche, 0);
  g.drawImage(logo, 0, -haut);
  g.font = g0.font;
  g.fillStyle = '#000000';
  g.textAlign = 'center';
  g.fillText(slogan, centre, hl + espace + m.actualBoundingBoxAscent);
  return c;
}

export async function logoCanvas(path, largeur = 4096, { sansTexte = false } = {}) {
  try {
    const src = await (await fetch(assetUrl(path))).text();
    const doc = new DOMParser().parseFromString(src, 'image/svg+xml');
    const svg = doc.documentElement;
    const [, , vw, vh] = svg.getAttribute('viewBox').split(/[\s,]+/).map(Number);
    const k = largeur / vw;
    const W = largeur;
    const H = Math.round(vh * k);
    const css = svgClasses([...doc.querySelectorAll('style')].map((s) => s.textContent).join('\n'));
    const textes = [...doc.querySelectorAll('text')];
    textes.forEach((t) => t.remove());
    svg.setAttribute('width', W);
    svg.setAttribute('height', H);
    const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg)], { type: 'image/svg+xml' }));
    const img = new Image();
    img.src = url;
    await img.decode();
    URL.revokeObjectURL(url);
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const g = c.getContext('2d');
    g.drawImage(img, 0, 0, W, H);
    if (textes.length && !sansTexte) {
      const face = new FontFace(POLICE.nom, `url(${POLICE.fichier})`, { style: 'italic' });
      document.fonts.add(await face.load());
      for (const t of textes) {
        const st = Object.assign({}, ...(t.getAttribute('class') ?? '').split(/\s+/).map((n) => css[n] ?? {}));
        const [tx, ty] = (t.getAttribute('transform')?.match(/translate\(([^)]+)\)/)?.[1] ?? '0 0').split(/[\s,]+/).map(Number);
        const fs = parseFloat(st['font-size'] ?? '16');
        g.fillStyle = st.fill ?? '#000';
        g.font = `italic ${fs * k}px "${POLICE.nom}"`;
        const spans = t.querySelectorAll('tspan').length ? [...t.querySelectorAll('tspan')] : [t];
        for (const s of spans) {
          const ss = Object.assign({}, st, ...(s.getAttribute('class') ?? '').split(/\s+/).map((n) => css[n] ?? {}));
          g.letterSpacing = `${parseFloat(ss['letter-spacing'] ?? '0') * fs * k}px`; // en em dans le SVG
          g.fillText(s.textContent, (tx + parseFloat(s.getAttribute('x') ?? '0')) * k, (ty + parseFloat(s.getAttribute('y') ?? '0')) * k);
        }
      }
    }
    return c;
  } catch (e) {
    console.warn('Logo Today introuvable ou illisible :', path, e);
    return null;
  }
}

// Bande courbe collée au fond courbe d'une niche (rayon r), de `largeur` vue de face, centrée sur l'axe a.
// La texture est répartie selon la position vue de face (pas selon l'angle) : le logo n'est pas déformé.
function curvedPanel(r, a, largeur, y0, y1, material, n = 64) {
  const d = [Math.sin(a), -Math.cos(a)]; // vers le fond
  const e = [Math.cos(a), Math.sin(a)];  // vers la droite du visiteur qui regarde le fond
  const pos = [];
  const uv = [];
  for (let i = 0; i <= n; i++) {
    const l = -largeur / 2 + (largeur * i) / n;
    const s = Math.sqrt(r * r - l * l);
    for (const [y, v] of [[y0, 0], [y1, 1]]) {
      pos.push(s * d[0] + l * e[0], y, s * d[1] + l * e[1]);
      uv.push(i / n, v);
    }
  }
  const index = [];
  for (let i = 0; i < n; i++) {
    const A = 2 * i, D = A + 1, B = A + 2, C = A + 3;
    index.push(A, B, C, A, C, D);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(index);
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, material);
}

// Morceau d'anneau plein entre les rayons r0 et r1, de l'angle de plan a0 à a1 (a0 < a1), de la hauteur y0
// à y1. Les faces courbes ont des normales lisses (un métal à facettes se lirait en bandes) :
// cylindres extérieur et intérieur (vu de dedans : face arrière), anneaux dessus et dessous, deux bouts.
// Conventions de Three.js : cylindre x = r·sin θ, z = r·cos θ → θ = π − a ; anneau couché (x, −y) → φ = π/2 − a.
const TAU = Math.PI * 2;
function anneau(r0, r1, a0, a1, y0, y1, [avant, arriere, double]) {
  const g = new THREE.Group();
  const h = y1 - y0, da = Math.min(a1 - a0, TAU);
  const n = Math.max(8, Math.ceil((da * 180) / Math.PI)); // un côté par degré
  const cyl = (r, m) => {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, n, 1, true, Math.PI - a1, da), m);
    c.position.y = y0 + h / 2;
    return c;
  };
  g.add(cyl(r1, avant), cyl(r0, arriere));
  for (const [y, m] of [[y1, avant], [y0, arriere]]) {
    const d = new THREE.Mesh(new THREE.RingGeometry(r0, r1, n, 1, Math.PI / 2 - a1, da).rotateX(-Math.PI / 2), m);
    d.position.y = y;
    g.add(d);
  }
  for (const a of da < TAU ? [a0, a1] : []) { // un anneau fermé n'a pas de bouts
    const bout = new THREE.Mesh(new THREE.PlaneGeometry(r1 - r0, h), double);
    const rm = (r0 + r1) / 2;
    bout.position.set(rm * Math.sin(a), y0 + h / 2, -rm * Math.cos(a));
    bout.rotation.y = Math.PI / 2 - a; // largeur le long du rayon
    g.add(bout);
  }
  return g;
}

// Inox du comptoir : un métal ne montre que ce qu'il reflète. Le reflet est une vue de la rotonde prise
// une fois depuis le centre, comptoir caché (refleterRotonde, appelée par main.js quand tout est prêt)
const refletRotonde = new THREE.WebGLCubeRenderTarget(512, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
// chaque matière en trois faces : avant, arrière (intérieur des cylindres, dessous), double (bouts)
const troisFaces = (m) => [m, Object.assign(m.clone(), { side: THREE.BackSide }), Object.assign(m.clone(), { side: THREE.DoubleSide })];
const { facade: F, inox: I } = CAISSE.matieres;
const blanc = troisFaces(new THREE.MeshStandardMaterial({ color: F.couleur, roughness: F.rugosite, metalness: 0, emissive: new THREE.Color().setScalar(F.eclat) }));
const blancTrame = avecTrameComptoir(blanc[0].clone());
// inox brossé : métal à reflet étiré le long du brossage (anisotropie, dans le sens u des coordonnées de texture :
// le tour du comptoir sur les faces courbes)
const inox = troisFaces(new THREE.MeshPhysicalMaterial({
  color: I.teinte, metalness: 1, roughness: I.rugosite, anisotropy: I.brossage, envMap: refletRotonde.texture,
}));

export function refleterRotonde(renderer, scene, store, reflet) {
  const caisse = store.group.getObjectByName('caisse-today');
  const cam = new THREE.CubeCamera(0.05, 60, refletRotonde);
  cam.position.set(0, 1.5, 0);
  caisse.visible = false;
  reflet.sans(() => cam.update(renderer, scene));
  caisse.visible = true;
}

// Comptoir caisse au centre : socle en retrait, façade, plateau qui déborde (store-layout.js, CAISSE)
function buildCaisse(c = CAISSE) {
  const g = new THREE.Group();
  g.name = 'caisse-today';
  const { a0, a1 } = caisseAngles(c);
  const ri = c.rayon - c.profondeur, ro = c.rayon - c.plateau.debord; // façade
  const yp = c.hauteur - c.plateau.epaisseur;
  const s = c.socle;
  // le retrait du socle (et le débord du plateau) se fait aussi aux deux bouts, s'il y a une ouverture
  const ouvert = c.arc < 360;
  const da = ouvert ? s.retrait / (c.rayon - c.profondeur / 2) : 0;
  g.add(anneau(ri + s.retrait, ro - s.retrait, a0 + da, a1 - da, 0, s.hauteur, inox));
  const facade = anneau(ri, ro, a0, a1, s.hauteur, yp, blanc);
  facade.children[0].material = blancTrame; // face extérieure : les points (trame.js)
  g.add(facade);
  const db = ouvert ? c.plateau.debord / (c.rayon - c.profondeur / 2) : 0;
  g.add(anneau(ri - c.plateau.debord, c.rayon, a0 - db, a1 + db, yp, c.hauteur, inox));
  return g;
}

// Halo du luminaire sur le plafond : clair sur l'anneau, fondu vers l'intérieur et l'extérieur
function haloAnneau(rIn, rOut, rMax) {
  const s = 1024;
  const c = document.createElement('canvas');
  c.width = c.height = s;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  const t = (r) => Math.min(1, Math.max(0, r / rMax));
  const lum = (a) => `rgba(255,250,240,${a})`;
  grad.addColorStop(0, lum(0));                          // centre plus gris, comme sur la photo
  grad.addColorStop(t(rIn), lum(0.06));
  grad.addColorStop(t(rIn + (rOut - rIn) * 0.5), lum(0.3));
  grad.addColorStop(t(rIn + (rOut - rIn) * 0.85), lum(0.75));
  grad.addColorStop(t(rOut), lum(1));                    // le plus clair contre l'anneau, côté intérieur
  grad.addColorStop(t(rOut + (rMax - rOut) * 0.3), lum(0.45));
  grad.addColorStop(t(rOut + (rMax - rOut) * 0.65), lum(0.12));
  grad.addColorStop(1, lum(0));
  g.fillStyle = grad;
  g.fillRect(0, 0, s, s);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Luminaire anneau au plafond, au centre de la rotonde (store-layout.js, LUMINAIRE)
function buildLuminaire(L = LUMINAIRE) {
  const g = new THREE.Group();
  g.name = 'luminaire-today';
  const H = CONFIG.wallHeight;
  const r1 = L.diametre / 2, r0 = r1 - L.largeur, y0 = H - L.epaisseur;
  const metal = troisFaces(new THREE.MeshStandardMaterial({ color: L.couleur, roughness: 0.4, metalness: 0 }));
  g.add(anneau(r0, r1, 0, TAU, y0, H - 0.001, metal));
  // diffuseur : blanc pur, sans ombrage, juste sous le liseré
  const diffuseur = new THREE.Mesh(
    new THREE.RingGeometry(r0 + L.lisere, r1 - L.lisere, 256).rotateX(Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: '#FFFFFF', toneMapped: false }),
  );
  diffuseur.position.y = y0 - 0.002;
  g.add(diffuseur);
  // halo sur le plafond
  const rMax = r1 + L.halo.largeur;
  const halo = new THREE.Mesh(
    new THREE.PlaneGeometry(2 * rMax, 2 * rMax).rotateX(Math.PI / 2),
    new THREE.MeshBasicMaterial({
      map: haloAnneau(r0 - L.halo.interieur, r1, rMax), transparent: true, opacity: L.halo.intensite,
      depthWrite: false, blending: THREE.AdditiveBlending,
    }),
  );
  halo.position.y = H - 0.004;
  g.add(halo);
  g.traverse((o) => { o.raycast = () => {}; }); // transparent au viseur
  return g;
}

// Meuble posé dans sa niche (rooms/today.js, mobilier ; niche à sa taille : store-layout.js). Le modèle est
// recentré d'après sa boîte : milieu de l'emprise au point de pose, pieds sur le seuil, face (+Z) vers le centre.
// Orange Today sur les meubles (demande de Jordan, 15 déc.) : toute matière orange sans texture (teinte de 0 à 40°,
// saturée), et celles que la pièce nomme dans son champ `orange` (le lampadaire ZigLight, framboise à l'origine),
// prend l'orange de la charte, sans le reflet de la pièce claire : elle paraît alors du même orange que les points
// des murs et le tissu du canapé ; le vernis (clearcoat) garde les reflets des spots. Une matière nommée qui a
// une texture (le plateau de la table Tulipe, imprimé de points orange) garde sa texture et perd seulement le reflet
const hsl = {};
function estOrange(mat, q) {
  if ((q.orange ?? []).includes(mat.name)) return true;
  if (mat.map || !mat.color || mat.metalness > 0.5) return false;
  mat.color.getHSL(hsl, THREE.SRGBColorSpace);
  return hsl.h * 360 <= 40 && hsl.s > 0.7 && hsl.l > 0.2 && hsl.l < 0.7;
}

// Luminaire allumé (le lampadaire ZigLight, demande de Jordan, 15 déc.) : sa matière `lumiere.materiau` devient
// une couleur unie, sans éclairage (la lumière, en son centre, la saturait en blanc : il disparaissait sur le halo
// du mur), et une vraie lumière ponctuelle, chaude, part de son centre, de portée limitée (`portee`, m ; intensité
// en candela) ; sans ombre (le globe la cacherait, et chaque ombre coûte)
function allumer(g, L) {
  g.updateMatrixWorld(true);
  const boite = new THREE.Box3();
  g.traverse((o) => {
    if (!o.isMesh || ![o.material].flat().some((m) => m.name === L.materiau)) return;
    const allume = new THREE.MeshBasicMaterial({ color: L.couleur ?? '#FFD9A8', name: L.materiau });
    o.material = Array.isArray(o.material) ? o.material.map((m) => (m.name === L.materiau ? allume : m)) : allume;
    o.castShadow = false;
    boite.expandByObject(o);
  });
  if (boite.isEmpty()) return console.warn(`Lumière : matière ${L.materiau} absente`);
  const lum = new THREE.PointLight(L.couleur ?? '#FFD9A8', L.intensite, L.portee, 2);
  lum.name = 'lumiere-meuble';
  lum.position.copy(g.worldToLocal(boite.getCenter(new THREE.Vector3())));
  g.add(lum);
}

async function buildMeuble(n, orange) {
  const q = n.meuble;
  try {
    const p = poseMeuble(n);
    const objet = await loadModel(assetUrl(q.modele));
    objet.scale.setScalar(p.echelle); // agrandi pour l'exposition (×1,3, store-layout.js)
    // les matières mates (tissu, caoutchouc) sont éclairées comme les murs, sans le reflet d'une pièce claire de
    // model.js : le tissu orange (#E5611B) paraît alors du même orange que les points de la trame (mesuré à
    // l'écran : #DB5D1B contre #D65A19 ; #FFA74E avec le reflet) ; l'inox et les coques brillantes le gardent
    objet.traverse((o) => {
      if (!o.isMesh) return;
      for (const mat of [o.material].flat()) {
        if ((q.chrome ?? []).includes(mat.name)) {
          // chrome poli miroir (chaise longue Fold, demande de Jordan, 15 déc.) : métal sans rugosité qui reflète
          // la rotonde (la vue prise pour l'inox du comptoir) plutôt que la salle générique de model.js
          Object.assign(mat, { metalness: 1, roughness: 0.03, envMap: refletRotonde.texture, envMapIntensity: 1 });
          mat.color.setRGB(0.96, 0.96, 0.97);
        } else if (orange && estOrange(mat, q)) {
          if (!mat.map) mat.color.set(orange);
          mat.envMapIntensity = 0;
        } else if (!mat.metalness && mat.roughness >= 0.5) mat.envMapIntensity = 0;
      }
      o.castShadow = o.receiveShadow = true; // ombre portée sous les spots de sa niche
    });
    // tourné s'il le faut (le pouf, de profil), puis recentré sur son emprise au sol
    const tourne = new THREE.Group();
    tourne.rotation.y = ((q.rotation ?? 0) * Math.PI) / 180;
    tourne.add(objet);
    const b = new THREE.Box3().setFromObject(tourne);
    tourne.position.set(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2);
    const g = new THREE.Group();
    g.name = `meuble-N${n.numero}`;
    g.position.set(p.x, p.y, p.z);
    g.rotation.y = p.yaw;
    g.add(tourne);
    if (q.lumiere) allumer(g, q.lumiere);
    return g;
  } catch (e) {
    console.warn(`Meuble absent ou illisible (${q.modele})`, e);
    return null;
  }
}

// Spots encastrés au plafond d'une niche meublée (store-layout.js, SPOTS) : bague blanche au ras du plafond,
// réflecteur gris, lentille lumineuse (disques affleurants) ; ombres portées du meuble ; et une vraie lumière (SpotLight) vers le meuble, de portée limitée à la
// niche (le sol de la rotonde, plus bas, n'est pas touché)
const bague = new THREE.MeshStandardMaterial({ color: '#F4F4F2', roughness: 0.6, metalness: 0 });
const reflecteur = new THREE.MeshStandardMaterial({ color: '#8E8E8E', roughness: 0.35, metalness: 0 });
const lentille = new THREE.MeshBasicMaterial({ color: SPOTS.couleur, toneMapped: false });
function buildSpots(n, S = SPOTS) {
  const g = new THREE.Group();
  g.name = `spots-N${n.numero}`;
  const r = S.diametre / 2;
  for (const sp of spotsNiche(n)) {
    const f = new THREE.Group();
    f.position.set(sp.x, sp.y, sp.z);
    // affleurant : trois disques juste sous le plafond plein de la niche (faces vers le bas)
    const disque = (r0, r1, m, y) => {
      const d = new THREE.Mesh(new THREE.RingGeometry(r0, r1, 32).rotateX(Math.PI / 2), m);
      d.position.y = y;
      return d;
    };
    f.add(disque(r * 0.78, r, bague, -0.002), disque(r * 0.45, r * 0.78, reflecteur, -0.002), disque(0, r * 0.45, lentille, -0.003));
    const lum = new THREE.SpotLight(S.couleur, sp.intensite, sp.portee, (sp.angle * Math.PI) / 180, sp.penombre, 2);
    lum.position.set(sp.x, sp.y - 0.01, sp.z);
    lum.target.position.set(sp.cible.x, sp.cible.y, sp.cible.z);
    // ombre du meuble (sur le sol et les parois de la niche, et sur lui-même) : seules ces lampes en font,
    // calculées une fois (main.js : la scène ne bouge pas)
    lum.castShadow = true;
    Object.assign(lum.shadow, { bias: -0.0004, normalBias: 0.015, radius: 4 });
    lum.shadow.mapSize.set(S.ombre, S.ombre);
    Object.assign(lum.shadow.camera, { near: 0.05, far: sp.portee });
    g.add(f, lum, lum.target);
  }
  g.traverse((o) => { o.raycast = () => {}; }); // transparent au viseur
  return g;
}

// Cartel d'un meuble : plaque de verre inclinée sur un pupitre blanc, devant, au coin droit de sa niche,
// texte noir imprimé dessus (cartelNiche)
const blancPupitre = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.9, metalness: 0 });
function buildCartelMeuble(n, register, C = CARTEL_NICHE) {
  const c = n.meuble.cartel;
  const pose = cartelNiche(n, C);
  const a = C.inclinaison;
  const groupe = new THREE.Group();
  groupe.position.set(pose.x, pose.y, pose.z);
  groupe.rotation.y = pose.yaw;
  groupe.name = `cartel-N${n.numero}`;
  // pupitre en biseau : haut derrière, bas devant (vers le visiteur, +Z)
  const d = pose.d, h = C.hauteur * Math.sin(a), w = C.largeur + 0.02;
  const forme = new THREE.Shape([new THREE.Vector2(d / 2, 0), new THREE.Vector2(-d / 2, 0), new THREE.Vector2(-d / 2, h)]);
  const pupitre = new THREE.Mesh(new THREE.ExtrudeGeometry(forme, { depth: w, bevelEnabled: false }).rotateY(-Math.PI / 2).translate(w / 2, 0, 0), blancPupitre);
  pupitre.castShadow = pupitre.receiveShadow = true;
  groupe.add(pupitre);
  const { object, face } = plaqueVerre(C.largeur, C.hauteur, { ombre: false });
  const donnees = { ...c, prix: prixEuros(c.prix) };
  const normal = makeTexture(prixCanvas(donnees, C.largeur / C.hauteur));
  const vise = makeTexture(prixCanvas(donnees, C.largeur / C.hauteur, true));
  const texte = new THREE.Mesh(
    new THREE.PlaneGeometry(C.largeur, C.hauteur),
    new THREE.MeshBasicMaterial({ map: normal, transparent: true, depthWrite: false }),
  );
  texte.position.z = face;
  texte.renderOrder = 2;
  texte.userData.setLit = (on) => { texte.material.map = on ? vise : normal; };
  object.add(texte);
  // clic sur le cartel (ou son pupitre) : panneau avec tout son texte (demande de Jordan, 15 déc.)
  register?.([texte, pupitre], { kind: 'oeuvre', hover: texte, content: cartelMeublePanel(c) });
  object.position.set(0, h / 2, 0);
  object.rotation.x = -(Math.PI / 2 - a);
  groupe.add(object);
  return groupe;
}

export async function buildStore(data, { register } = {}) {
  const group = new THREE.Group();
  group.name = 'boutique-today';
  await chargerTrame(data.trame); // points du sol et des murs (matériaux : ring.js)
  const c = CAISSE;
  await chargerTrameComptoir(data.trame.comptoir, {
    axe: caisseAngles(c).axe, rayon: c.rayon - c.plateau.debord,
    bas: c.socle.hauteur, hauteur: c.hauteur - c.plateau.epaisseur - c.socle.hauteur,
  });
  // logo : sa hauteur = celle de la façade moins `marge` en haut et en bas (centré par trame.js)
  const logoC = data.trame.comptoir?.logo;
  const facade = c.hauteur - c.plateau.epaisseur - c.socle.hauteur;
  if (logoC) {
    const r = { ...logoC, hauteur: logoC.hauteur ?? facade - 2 * logoC.marge };
    const dessin = logoC.slogan ? await logoStoreCanvas(logoC.image, { ...logoC, hauteur: r.hauteur }) : await logoCanvas(logoC.image, 2048);
    logoComptoir(dessin, r, c.rayon - c.plateau.debord);
  }
  const texteC = data.trame.comptoir?.texte;
  if (texteC) logoComptoir(await texteCanvas(texteC.texte), texteC, c.rayon - c.plateau.debord);

  // le logo au fond de la grande niche, à 20 cm de ses bords
  const sig = niches().find((n) => n.signature);
  const canvas = sig && data.logo ? await logoCanvas(data.logo) : null;
  if (canvas) {
    const m = ROTONDE.signature.marge;
    const largeur = (ROTONDE.hauteur - 2 * m) * LOGO.ratio;
    const material = new THREE.MeshStandardMaterial({ map: makeTexture(canvas), transparent: true, roughness: 0.9, metalness: 0 });
    const logo = curvedPanel(RR + ROTONDE.profondeur - 0.01, sig.a, largeur, ROTONDE.bas + m, ROTONDE.bas + ROTONDE.hauteur - m, material);
    logo.name = 'logo-today';
    group.add(logo);
  }

  group.add(buildCaisse());
  group.add(buildLuminaire());
  for (const m of await Promise.all(niches(ROTONDE, data.mobilier).filter((n) => n.meuble).map((n) => buildMeuble(n, data.couleurs?.orange)))) {
    if (m) group.add(m);
  }
  for (const n of niches(ROTONDE, data.mobilier).filter((x) => x.meuble)) group.add(buildSpots(n));
  for (const n of niches(ROTONDE, data.mobilier).filter((x) => x.meuble?.cartel)) group.add(buildCartelMeuble(n, register));

  return { group, obstacles: storeObstacles() };
}
