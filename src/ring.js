import * as THREE from 'three';
import { CONFIG } from './config.js';
import { sectorCenter, sectorBounds, cylinderTheta, ringTheta } from './geometry.js';
import { ROOMS } from '../rooms/index.js';
import { makeTexture, doorSignCanvas, fontsReady } from './canvas.js';
import { doorSigns, SIGN, ROTONDE as PANNEAU_ROTONDE } from './signage.js';
import { ROTONDE, PASSAGES, SPOTS, niches, spotsNiche, rotundaWallPieces } from './store-layout.js';
import { avecTrame } from './trame.js';
import { plaqueVerre } from './artwork.js';
import { doorSignTextBox } from './draw.js';
import { logoCanvas } from './store.js';

const {
  innerRadius: RI, outerRadius: RO, rotundaRadius: RR, wallHeight: H,
  wallThickness: WT, doorWidth: DW, sectorAngle: SA, sectorCount: N, passageSectors, closedDoors,
  doorHeight: DOOR_H,
} = CONFIG;
const NEUTRAL = '#FFFFFF';
const TAU = Math.PI * 2;

const mat = (color, side = THREE.FrontSide) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.95, metalness: 0, side });
// Sol en marbre marron poli (image Adobe Stock fournie par Jordan, assets/textures/marbre-sol.jpg).
// Sans joints visibles : l'image est rendue raccordable (fondu avec sa copie décalée d'une demi-image,
// dont les bords tombent au milieu), puis répétée tous les 6 × 3 m. Les reflets : reflection.js.
// Les UV de RingGeometry couvrent un carré de 2 × rayon extérieur : une texture par rayon.
export const MARBRE = { w: 6, h: 3, image: 'assets/textures/marbre-sol.jpg' };
const marbre = { canvas: null, textures: [], mats: new Map() };

// Image raccordable : copie décalée d'une demi-image (raccord continu sur les bords), recouverte au
// centre par l'image d'origine à travers un masque qui s'efface vers les bords
function seamless(img, W, H) {
  const out = document.createElement('canvas');
  out.width = W;
  out.height = H;
  const g = out.getContext('2d');
  for (const [dx, dy] of [[0, 0], [-1, 0], [0, -1], [-1, -1]]) {
    g.drawImage(img, W / 2 + dx * W, H / 2 + dy * H, W, H);
  }
  const top = document.createElement('canvas');
  top.width = W;
  top.height = H;
  const t = top.getContext('2d');
  t.drawImage(img, 0, 0, W, H);
  t.globalCompositeOperation = 'destination-in';
  const fade = (x0, y0, x1, y1) => {
    const gr = t.createLinearGradient(x0, y0, x1, y1);
    gr.addColorStop(0, 'rgba(0,0,0,0)');
    gr.addColorStop(0.3, 'rgba(0,0,0,1)');
    gr.addColorStop(0.7, 'rgba(0,0,0,1)');
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    return gr;
  };
  t.fillStyle = fade(0, 0, W, 0);
  t.fillRect(0, 0, W, H);
  t.fillStyle = fade(0, 0, 0, H);
  t.fillRect(0, 0, W, H);
  g.drawImage(top, 0, 0);
  return out;
}

export const reflectiveMaterials = [];
function marbleMat(outerRadius) {
  if (!marbre.mats.has(outerRadius)) {
    if (!marbre.canvas) {
      const c = document.createElement('canvas');
      c.width = 2048;
      c.height = 1024;
      const g = c.getContext('2d');
      g.fillStyle = '#5A3E2B'; // teinte d'attente (ou si l'image manque)
      g.fillRect(0, 0, c.width, c.height);
      marbre.canvas = c;
      const img = new Image();
      img.onload = () => {
        g.drawImage(seamless(img, c.width, c.height), 0, 0);
        marbre.textures.forEach((t) => { t.needsUpdate = true; });
      };
      img.src = MARBRE.image;
    }
    if (!marbre.base) {
      marbre.base = makeTexture(marbre.canvas); // une seule image pour tous les sols en marbre (voir plaster)
      marbre.base.wrapS = marbre.base.wrapT = THREE.RepeatWrapping;
    }
    const t = marbre.base.clone();
    t.repeat.set((2 * outerRadius) / MARBRE.w, (2 * outerRadius) / MARBRE.h);
    marbre.textures.push(t);
    const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.25, metalness: 0 });
    reflectiveMaterials.push(m);
    marbre.mats.set(outerRadius, m);
  }
  return marbre.mats.get(outerRadius);
}

// Murs en plâtre blanc (image Adobe Stock fournie par Jordan, assets/textures/mur-platre.jpg).
// Seul le grain est gardé : on retire les variations lentes de la photo (dégradés de lumière) pour ne
// pas voir de bandes ; le blanc moyen reste très clair. Répétition en miroir : sur un grain aussi fin,
// elle ne se voit pas et ne crée aucun raccord.
// Un carreau de texture = 2,5 × 0,98 m ; chaque mur a sa répétition selon sa taille.
export const PLATRE = { w: 2.5, h: 2.5 * (800 / 2048), image: 'assets/textures/mur-platre.jpg', moyen: 248, contraste: 1.6 };
const platre = { canvas: null, textures: [], base: null };
function plasterCanvas() {
  if (platre.canvas) return platre.canvas;
  const c = document.createElement('canvas');
  c.width = 2048;
  c.height = 800;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.fillStyle = `rgb(${PLATRE.moyen},${PLATRE.moyen},${PLATRE.moyen})`;
  g.fillRect(0, 0, c.width, c.height);
  platre.canvas = c;
  const img = new Image();
  img.onload = () => {
    const W = c.width;
    const Hh = c.height;
    const base = document.createElement('canvas');
    base.width = W;
    base.height = Hh;
    base.getContext('2d').drawImage(img, 0, 0, W, Hh);
    const flou = document.createElement('canvas');
    flou.width = W;
    flou.height = Hh;
    const f = flou.getContext('2d', { willReadFrequently: true });
    // flou sans effet de bord : mosaïque 3 × 3 en miroir (comme la répétition), on garde le centre.
    // Calculé au huitième de la taille (un flou large n'a pas besoin de détail) : rapide au chargement.
    const k = 8;
    const w8 = W / k;
    const h8 = Hh / k;
    const mosaique = document.createElement('canvas');
    mosaique.width = 3 * w8;
    mosaique.height = 3 * h8;
    const m = mosaique.getContext('2d');
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 3; j++) {
        const sx = i === 1 ? 1 : -1;
        const sy = j === 1 ? 1 : -1;
        m.setTransform(sx, 0, 0, sy, sx > 0 ? i * w8 : (i + 1) * w8, sy > 0 ? j * h8 : (j + 1) * h8);
        m.drawImage(base, 0, 0, w8, h8);
      }
    }
    const petit = document.createElement('canvas');
    petit.width = 3 * w8;
    petit.height = 3 * h8;
    const p8 = petit.getContext('2d');
    p8.filter = `blur(${20 / k}px)`;
    p8.drawImage(mosaique, 0, 0);
    f.imageSmoothingQuality = 'high';
    f.drawImage(petit, w8, h8, w8, h8, 0, 0, W, Hh);
    const o = base.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, W, Hh).data;
    const b = f.getImageData(0, 0, W, Hh).data;
    const out = g.createImageData(W, Hh);
    for (let i = 0; i < o.length; i += 4) {
      const v = Math.max(0, Math.min(255, PLATRE.moyen + (o[i + 1] - b[i + 1]) * PLATRE.contraste));
      out.data[i] = out.data[i + 1] = out.data[i + 2] = v;
      out.data[i + 3] = 255;
    }
    g.putImageData(out, 0, 0);
    platre.textures.forEach((t) => { t.needsUpdate = true; });
  };
  img.src = PLATRE.image;
  return c;
}

// Matériau de mur en plâtre, pour une surface de longueur × hauteur (mètres).
// Chaque mur a sa propre répétition, mais toutes les textures sont des copies (`clone`) d'une seule : elles
// partagent la même image, envoyée une seule fois à la carte graphique. (Avant le 15 déc., une image par
// mur : 129 envois de 2048 × 800, ~1 Go de mémoire vidéo, 6 s de préparation et des à-coups en marchant.)
function plaster(color, side) {
  return (length, height) => {
    if (!platre.base) {
      platre.base = makeTexture(plasterCanvas());
      platre.base.wrapS = platre.base.wrapT = THREE.MirroredRepeatWrapping;
      platre.textures.push(platre.base);
    }
    const t = platre.base.clone();
    t.repeat.set(length / PLATRE.w, height / PLATRE.h);
    platre.textures.push(t);
    return new THREE.MeshStandardMaterial({ color, map: t, roughness: 0.95, metalness: 0, side });
  };
}
const materialFor = (m, length, height) => (typeof m === 'function' ? m(length, height) : m);

// UV en mètres sur les 6 faces d'une boîte (tableaux de portes, dessous de linteau, épaisseur des murs) :
// le grain du plâtre a la même échelle partout, au lieu d'être écrasé sur les faces étroites.
// Ordre des faces de BoxGeometry : +x, −x, +y, −y, +z, −z (4 sommets chacune).
function metricBoxUV(geo, ox, oy) {
  const p = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const f = Math.floor(i / 4);
    const x = p.getX(i) + ox;
    const y = p.getY(i) + oy;
    const z = p.getZ(i);
    const [a, b] = f < 2 ? [z, y] : f < 4 ? [x, z] : [x, y];
    uv.setXY(i, a / PLATRE.w, b / PLATRE.h);
  }
  uv.needsUpdate = true;
  return geo;
}

// Nuances de blanc selon l'orientation du mur (la lumière ne tombe pas pareil partout) :
// c'est ce qui fait lire les angles
const NUANCE = { exterieur: 1, interieur: 0.965, radial: 0.92, plafond: 0.86 };
const shade = (color, f) => new THREE.Color(color).multiplyScalar(f);

const segmentsFor = (len) => Math.max(2, Math.ceil(len / (Math.PI / 48)));

function arcWall(radius, a0, a1, y0, y1, material) {
  const { thetaStart, thetaLength } = cylinderTheta(a0, a1);
  const geo = new THREE.CylinderGeometry(radius, radius, y1 - y0, segmentsFor(thetaLength), 1, true, thetaStart, thetaLength);
  const size = { length: radius * (a1 - a0), height: y1 - y0 };
  const mesh = new THREE.Mesh(geo, materialFor(material, size.length, size.height));
  mesh.position.y = (y0 + y1) / 2;
  mesh.userData.size = size;
  return mesh;
}

export function flatRing(r0, r1, a0, a1, y, material) {
  const { thetaStart, thetaLength } = ringTheta(a0, a1);
  const geo = new THREE.RingGeometry(r0, r1, segmentsFor(thetaLength), 1, thetaStart, thetaLength);
  geo.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.y = y;
  return mesh;
}

// Mur droit partant du centre, à l'angle de plan donné ; `pieces` = tronçons [de, à, y0, y1] le long du mur
function straightWall(angle, pieces, zOffset, material) {
  const g = new THREE.Group();
  for (const [from, to, y0, y1] of pieces) {
    const geo = new THREE.BoxGeometry(to - from, y1 - y0, WT);
    const box = typeof material === 'function'
      ? new THREE.Mesh(metricBoxUV(geo, (from + to) / 2, (y0 + y1) / 2), material(PLATRE.w, PLATRE.h))
      : new THREE.Mesh(geo, material);
    box.position.set((from + to) / 2, (y0 + y1) / 2, zOffset);
    g.add(box);
  }
  g.rotation.y = Math.PI / 2 - angle;
  return g;
}

export function buildRing() {
  const group = new THREE.Group();
  const gapIn = DW / RI;
  const gapRot = DW / RR;
  const neutralDouble = plaster(NEUTRAL, THREE.DoubleSide);
  const radialMat = plaster(shade(NEUTRAL, NUANCE.radial), THREE.DoubleSide);
  const ceilingMat = mat(shade(NEUTRAL, NUANCE.plafond), THREE.BackSide);
  const mid = (RI + RO) / 2;

  const sectors = {};
  // Secteurs : sol, mur extérieur, mur intérieur (percé aux passages)
  for (const room of ROOMS) {
    const k = room.sector;
    const [a0, a1] = sectorBounds(k);
    const c = sectorCenter(k);
    const parts = { floor: flatRing(RI, RO, a0, a1, 0, marbleMat(RO)), walls: [] };
    parts.walls.push(arcWall(RO, a0, a1, 0, H, plaster(room.palette.wall, THREE.BackSide)));
    const inner = plaster(shade(room.palette.wall, NUANCE.interieur), THREE.FrontSide);
    if (passageSectors.includes(k)) {
      parts.walls.push(arcWall(RI, a0, c - gapIn / 2, 0, H, inner));
      parts.walls.push(arcWall(RI, c + gapIn / 2, a1, 0, H, inner));
      const innerDouble = plaster(shade(room.palette.wall, NUANCE.interieur), THREE.DoubleSide);
      parts.walls.push(arcWall(RI, c - gapIn / 2, c + gapIn / 2, DOOR_H, H, innerDouble));
      // murs latéraux du passage entre la rotonde et le mur intérieur : même blanc que le mur intérieur,
      // à hauteur de porte, fermés par un plafond (pas de vide au-dessus du passage ; demande de Jordan, 10 déc.)
      const side = [[Math.sqrt(RR * RR - (DW / 2) ** 2), Math.sqrt(RI * RI - (DW / 2) ** 2), 0, DOOR_H]];
      group.add(straightWall(c, side, DW / 2 + WT / 2, innerDouble));
      group.add(straightWall(c, side, -(DW / 2 + WT / 2), innerDouble));
      group.add(passageCeiling(c, innerDouble));
    } else {
      parts.walls.push(arcWall(RI, a0, a1, 0, H, inner));
    }
    group.add(parts.floor, ...parts.walls);
    sectors[k] = parts;
  }
  group.userData.sectors = sectors;

  // Murs radiaux entre secteurs consécutifs, percés d'une porte centrée (sauf closedDoors)
  for (let k = 0; k < N; k++) {
    const angle = sectorCenter(k) + SA / 2;
    const pieces = closedDoors.includes(k)
      ? [[RI, RO, 0, H]]
      : [[RI, mid - DW / 2, 0, H], [mid + DW / 2, RO, 0, H], [mid - DW / 2, mid + DW / 2, DOOR_H, H]];
    group.add(straightWall(angle, pieces, 0, radialMat));
  }

  // Plafond du couloir et sol/plafond de la zone des passages
  // Le plafond (96 segments pour tout l'anneau) déborde de 5 cm derrière le mur extérieur (9 segments par salle) :
  // sans ce débord, ses cordes passent en retrait du mur entre deux sommets et laissent voir le fond noir
  group.add(flatRing(RR, RO + 0.05, 0, TAU, H, ceilingMat));
  group.add(flatRing(RR, RI, 0, TAU, 0, marbleMat(RI)));

  // Rotonde : sol blanc verni, plafond plein (l'oculus, un rond noir, a été retiré à la demande de Jordan, 15 déc.), mur percé des quatre passages et creusé de niches
  // (store-layout.js ; plans docs/boutique/*.svg) : 6 niches pour le mobilier, la grande niche blanche du logo orange
  // face à l'entrée par la salle 10
  const sol = new THREE.MeshStandardMaterial({ color: ROTONDE.sol.couleur, roughness: ROTONDE.sol.rugosite, metalness: 0, emissive: new THREE.Color().setScalar(ROTONDE.sol.eclat) });
  avecTrame(sol, 'sol');
  reflectiveMaterials.push(sol);
  const murTrame = (length, height) => avecTrame(neutralDouble(length, height), 'mur'); // points continus avec le sol
  group.add(new THREE.Mesh(new THREE.CircleGeometry(RR, 96).rotateX(-Math.PI / 2), sol));
  group.add(flatRing(0, RR, 0, TAU, H, ceilingMat));
  for (const [a0, a1, y0, y1] of rotundaWallPieces()) {
    group.add(arcWall(RR, a0, a1, y0, y1, murTrame));
  }
  for (const c of PASSAGES) group.add(arcWall(RR, c - gapRot / 2, c + gapRot / 2, DOOR_H, H, murTrame));
  for (const n of niches()) group.add(buildNiche(n));
  group.add(buildDoorSigns());
  return group;
}

// Intérieur d'une niche du mur de la rotonde, tout en plâtre blanc (ou de la couleur ROTONDE.signature.couleur pour la grande niche du logo) : fond (droit ou courbe), côtés parallèles
// à l'axe, seuil (à 20 cm du sol ; au sol si elle reçoit un meuble) et dessus. Coordonnées de la niche : s le long de l'axe (depuis le centre),
// l vers la droite du visiteur qui regarde le fond.
function buildNiche(n) {
  const g = new THREE.Group();
  const { bas: y0, hauteur, profondeur } = n; // à la taille du meuble qu'elle reçoit (store-layout.js, MARGES)
  const y1 = y0 + hauteur;
  const w = n.largeur / 2;
  const rb = RR + profondeur;
  const d = [Math.sin(n.a), -Math.cos(n.a)];
  const e = [Math.cos(n.a), Math.sin(n.a)];
  const at = (s, l) => [s * d[0] + l * e[0], s * d[1] + l * e[1]];
  const fondS = (l) => (n.fond === 'courbe' ? Math.sqrt(rb * rb - l * l) : rb);
  const murS = (l) => Math.sqrt(RR * RR - l * l);
  const fondNiche = (n.signature && ROTONDE.signature.couleur) || NEUTRAL;
  const blanc = (f) => plaster(shade(fondNiche, f), THREE.DoubleSide);

  // fond
  if (n.fond === 'courbe') {
    const h = Math.asin(w / rb);
    g.add(arcWall(rb, n.a - h, n.a + h, y0, y1, blanc(NUANCE.exterieur)));
  } else {
    const fond = new THREE.Mesh(new THREE.PlaneGeometry(2 * w, hauteur), materialFor(blanc(NUANCE.exterieur), 2 * w, hauteur));
    const [x, z] = at(rb, 0);
    fond.position.set(x, y0 + hauteur / 2, z);
    fond.rotation.y = -n.a; // regarde le centre
    g.add(fond);
  }
  // côtés : de la face du mur de la rotonde jusqu'au fond
  for (const l of [-w, w]) {
    const s0 = murS(l), s1 = fondS(l);
    const cote = new THREE.Mesh(new THREE.PlaneGeometry(s1 - s0, hauteur), materialFor(blanc(NUANCE.radial), s1 - s0, hauteur));
    const [x, z] = at((s0 + s1) / 2, l);
    cote.position.set(x, y0 + hauteur / 2, z);
    cote.rotation.y = Math.PI / 2 - n.a; // parallèle à l'axe de la niche
    g.add(cote);
  }
  // seuil et dessus : entre l'arc du mur de la rotonde et le fond
  const pts = [];
  const k = 24;
  for (let i = 0; i <= k; i++) { const l = -w + (2 * w * i) / k; pts.push(at(murS(l) - 0.01, l)); }
  for (let i = k; i >= 0; i--) { const l = -w + (2 * w * i) / k; pts.push(at(fondS(l), l)); }
  const forme = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, z)));
  // niche au sol (meuble, store-layout.js) : son sol 1 mm au-dessus de celui de la rotonde, qu'il touche
  for (const [y, f, nom] of [[Math.max(y0, 0.001), NUANCE.exterieur, 'sol-niche'], [y1, NUANCE.plafond, 'plafond-niche']]) {
    const geo = new THREE.ShapeGeometry(forme).rotateX(Math.PI / 2).translate(0, y, 0);
    const p = geo.attributes.position, uv = geo.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / PLATRE.w, p.getZ(i) / PLATRE.h);
    uv.needsUpdate = true;
    const m = new THREE.Mesh(geo, materialFor(blanc(f), PLATRE.w, PLATRE.h));
    m.name = nom;
    g.add(m);
  }
  // niche meublée éclairée par des spots : son sol, son fond et ses côtés reçoivent l’ombre du meuble (store.js) ; son sol
  // reçoit moins de lumière d'ambiance (SPOTS.ambiance) : avec l'ambiance du musée, forte, l'ombre ne s'y verrait
  // pas. Les parois et le plafond gardent toute l'ambiance (sinon la niche paraît grise, remarque de Jordan)
  if (n.meuble && spotsNiche(n).length) {
    const k = SPOTS.ambiance.toFixed(3);
    const chunk = THREE.ShaderChunk.lights_fragment_begin.replace('getAmbientLightIrradiance( ambientLightColor )', `getAmbientLightIrradiance( ambientLightColor ) * ${k}`);
    g.traverse((o) => {
      if (!o.isMesh) return;
      o.receiveShadow = true;
      if (o.name !== 'sol-niche') return;
      o.material.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_begin>', chunk); };
      o.material.customProgramCacheKey = () => `niche-ambiance-${k}`;
    });
  }
  return g;
}

// Plafond d'un passage, à hauteur de porte, entre le mur de la rotonde et le mur intérieur (bords courbes)
function passageCeiling(c, material) {
  const at = (l, r) => {
    const s = Math.sqrt(r * r - l * l);
    return new THREE.Vector2(s * Math.sin(c) + l * Math.cos(c), -s * Math.cos(c) + l * Math.sin(c));
  };
  const pts = [];
  const n = 16;
  for (let i = 0; i <= n; i++) pts.push(at(-DW / 2 + (DW * i) / n, RR - 0.02));
  for (let i = n; i >= 0; i--) pts.push(at(-DW / 2 + (DW * i) / n, RI + 0.02));
  // forme dans le plan (x, z) ; rotateX(π/2) la couche à plat, face vers le bas
  const geo = new THREE.ShapeGeometry(new THREE.Shape(pts)).rotateX(Math.PI / 2).translate(0, DOOR_H, 0);
  const p = geo.attributes.position, uv = geo.attributes.uv; // UV en mètres, comme les tableaux de portes
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / PLATRE.w, p.getZ(i) / PLATRE.h);
  uv.needsUpdate = true;
  return new THREE.Mesh(geo, materialFor(material, PLATRE.w, PLATRE.h));
}

// Panneaux au-dessus des portes : le nom de la salle où l'on entre (voir signage.js)
function buildDoorSigns() {
  const signs = new THREE.Group();
  const geo = new THREE.PlaneGeometry(SIGN.w, SIGN.h);
  const items = doorSigns(ROOMS).map((s) => {
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false }));
    m.position.set(s.x, s.y, s.z);
    m.rotation.y = s.yaw;
    m.renderOrder = 1;
    m.visible = false; // invisible tant que la texture n'est pas prête
    signs.add(m);
    return [m, s];
  });
  // les textures attendent les polices
  fontsReady().then(async () => {
    // logos à la place du nom (panneaux « Today » côté salles), chargés une fois
    const logos = {};
    for (const [, s] of items) if (s.label.logo && !(s.label.logo in logos)) logos[s.label.logo] = await logoCanvas(s.label.logo, 1024);
    for (const [m, s] of items) {
      if (logos[s.label.logo]) s.label = { ...s.label, image: logos[s.label.logo] };
      m.material.map = makeTexture(doorSignCanvas(s.label, SIGN.w / SIGN.h, true)); // sur verre : tout en noir
      m.material.needsUpdate = true;
      m.visible = true;
      signs.add(signOnGlass(m, s));
    }
  });
  return signs;
}

// Au-dessus de chaque porte, le nom est imprimé en noir sur une plaque de verre à entretoises, comme les
// cartels mais sans ombre, ajustée au texte avec MARGE_VERRE tout autour (demande de Jordan, 13 déc.)
const MARGE_VERRE = 0.05;
function signOnGlass(m, s) {
  const w = 1024, h = Math.round(w * SIGN.h / SIGN.w);
  const b = doorSignTextBox(document.createElement('canvas').getContext('2d'), w, h, s.label);
  const kx = SIGN.w / w, ky = SIGN.h / h;
  const W = (b.x1 - b.x0) * kx + 2 * MARGE_VERRE, Hp = (b.y1 - b.y0) * ky + 2 * MARGE_VERRE;
  // distance du panneau au mur (signage.js) : côté rotonde, le mur est concave et la plaque, plate, se tient
  // devant lui de la flèche de l'arc sur sa largeur ; côté salle, le mur du passage est convexe (la plaque le
  // touche au milieu) ; ailleurs, le mur radial est plat
  const recule = s.vu === -1 ? (SIGN.w * SIGN.w) / (8 * RR) + 0.01 - (W * W) / (8 * RR)
    : s.label.logo === PANNEAU_ROTONDE.logo ? 0.01 : 0.006;
  const g = new THREE.Group();
  g.position.set(s.x - s.nx * recule, s.y, s.z - s.nz * recule);
  g.rotation.y = s.yaw;
  const { object, face } = plaqueVerre(W, Hp, { ombre: false });
  object.position.set(((b.x0 + b.x1) / 2 - w / 2) * kx, (h / 2 - (b.y0 + b.y1) / 2) * ky, 0);
  g.add(object);
  m.removeFromParent();
  m.position.set(0, 0, face);
  m.rotation.set(0, 0, 0);
  m.renderOrder = 2;
  g.add(m);
  return g;
}
