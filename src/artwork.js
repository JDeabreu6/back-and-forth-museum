// Œuvre accrochée (avec cartel en bas à droite) et objet sur socle (photo détourée)
import * as THREE from 'three';
import { ART, FRAMES, SOCLE, supportOf, hangLayout, placeOnSlot, socleOf } from './layout.js';
import { buildFrame, buildSpot } from './frame.js';
import { cartelCanvas, placeholderCanvas, makeTexture } from './canvas.js';
import { loadModel } from './model.js';

const loader = new THREE.TextureLoader();
export const assetUrl = (path) => `assets/${path}`;

// PNG à fond transparent (logo, spécimen) accroché au mur : posé sur du blanc, comme un tirage
function onWhite(image) {
  const c = document.createElement('canvas');
  c.width = image.width;
  c.height = image.height;
  const g = c.getContext('2d');
  g.fillStyle = '#FFFFFF';
  g.fillRect(0, 0, c.width, c.height);
  g.drawImage(image, 0, 0);
  return new THREE.CanvasTexture(c);
}

// Image de l'œuvre, ou cartouche « Image à fournir » si elle est absente
async function loadArtTexture(o, { blanc = false } = {}) {
  try {
    let t = await loader.loadAsync(assetUrl(o.image));
    // décodée tout de suite, hors du fil principal : sinon le navigateur la décode au moment de l'envoyer à
    // la carte graphique, pendant qu'on marche (à-coup de plusieurs dizaines de ms par grande image)
    await t.image.decode?.().catch(() => {});
    if (blanc && o.image.endsWith('.png')) t = onWhite(t.image);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return { texture: t, ratio: t.image.width / t.image.height, real: true };
  } catch {
    return { texture: makeTexture(placeholderCanvas(o)), ratio: o.ratio, real: false };
  }
}

// Cartel : plaque de verre tenue à 2 cm du mur par quatre entretoises cylindriques en inox poli,
// texte imprimé en noir sur le verre (demande de Jordan, 10 déc.). Seul le texte répond au viseur.
const VERRE = { recul: 0.02, epaisseur: 0.006, marge: 0.022, entretoise: 0.009, depasse: 0.005 };
const verreFace = new THREE.MeshStandardMaterial({ color: '#EEF5F2', transparent: true, opacity: 0.22, roughness: 0.05, metalness: 0, depthWrite: false });
const verreTranche = new THREE.MeshStandardMaterial({ color: '#A9C9BE', transparent: true, opacity: 0.75, roughness: 0.1, metalness: 0 });

// Reflet de la salle pour l'inox poli (sans lui, un métal brillant paraît noir) : plafond et murs blancs,
// projecteurs, sol de marbre brun, dessinés dans une petite image équirectangulaire.
function salleReflet() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 128;
  const g = c.getContext('2d');
  const ciel = g.createLinearGradient(0, 0, 0, 128);
  ciel.addColorStop(0, '#FFFFFF');
  ciel.addColorStop(0.5, '#ECECEC');
  ciel.addColorStop(0.6, '#C9C6C2');
  ciel.addColorStop(0.68, '#8C7A6C');
  ciel.addColorStop(1, '#5E4B3E');
  g.fillStyle = ciel;
  g.fillRect(0, 0, 256, 128);
  g.fillStyle = '#FFFFFF';
  for (let i = 0; i < 6; i++) g.fillRect(14 + i * 42, 30, 6, 10); // projecteurs
  g.fillStyle = '#1A1A1A';
  for (let i = 0; i < 4; i++) g.fillRect(30 + i * 64, 56, 14, 8); // cadres noirs au mur
  const t = new THREE.CanvasTexture(c);
  t.mapping = THREE.EquirectangularReflectionMapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const inox = new THREE.MeshStandardMaterial({ color: '#F2F3F4', roughness: 0.12, metalness: 1, envMap: salleReflet(), envMapIntensity: 1.25 });
// entretoise : un cylindre plein, du mur jusqu'à 5 mm devant le verre
const LONG = VERRE.recul + VERRE.epaisseur + VERRE.depasse;
const entretoise = new THREE.CylinderGeometry(VERRE.entretoise, VERRE.entretoise, LONG, 32).rotateX(Math.PI / 2).translate(0, 0, LONG / 2);

// Plaque de verre W × H tenue par quatre entretoises, le mur en z = 0 ; renvoie le groupe et la cote
// (z) de la face avant, où poser le texte imprimé. ombre: false : sans l'ombre légère sur le mur
// (panneaux des portes, demande de Jordan, 13 déc. : elle faisait un carré gris)
export function plaqueVerre(W, H, { ombre: avecOmbre = true } = {}) {
  const object = new THREE.Group();
  const plaque = new THREE.Mesh(new THREE.BoxGeometry(W, H, VERRE.epaisseur), [verreTranche, verreTranche, verreTranche, verreTranche, verreFace, verreFace]);
  plaque.position.z = VERRE.recul + VERRE.epaisseur / 2;
  plaque.raycast = () => {};
  // ombre très légère de la plaque sur le mur, un peu plus bas (lumière du plafond)
  const ombre = new THREE.Mesh(new THREE.PlaneGeometry(W + 0.01, H + 0.01), new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.06, depthWrite: false }));
  ombre.position.set(0.004, -0.012, 0.002);
  ombre.raycast = () => {};
  object.add(plaque);
  if (avecOmbre) object.add(ombre);
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
    const x = sx * (W / 2 - VERRE.marge), y = sy * (H / 2 - VERRE.marge);
    const t = new THREE.Mesh(entretoise, inox);
    t.position.set(x, y, 0);
    t.raycast = () => {};
    object.add(t);
  }
  return { object, face: VERRE.recul + VERRE.epaisseur + 0.0008 };
}

function cartelMesh(o) {
  const W = ART.cartelW, H = ART.cartelH;
  const { object, face } = plaqueVerre(W, H);
  const normal = makeTexture(cartelCanvas(o, false, W / H));
  const lit = makeTexture(cartelCanvas(o, true, W / H));
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ map: normal, transparent: true, depthWrite: false }));
  mesh.position.z = face;
  // le texte est sur le verre, entre les entretoises : elles le dépassent de 5 mm
  mesh.renderOrder = 2;
  mesh.userData.setLit = (on) => { mesh.material.map = on ? lit : normal; };
  object.add(mesh);
  return { object, mesh };
}

// Œuvre accrochée dans son encadrement (cadre, toile ou écran), avec ombre, halo et projecteur
export async function hangArtwork(o, slotDef) {
  const { texture, ratio } = await loadArtTexture(o, { blanc: true });
  const support = supportOf(o);
  const f = FRAMES[support];
  const pad = f.border + f.mat;
  const maxH = o.hauteur ? Math.min(o.hauteur + 2 * pad, slotDef.maxH) : slotDef.maxH;
  const l = hangLayout(ratio, slotDef.maxW, maxH, pad);
  // recul calculé sur la largeur du halo, pour qu'il ne rentre pas dans le mur courbe
  const pose = placeOnSlot(slotDef, l.total + 1.2);
  const group = new THREE.Group();
  group.position.set(pose.x, 0, pose.z);
  group.rotation.y = pose.yaw;
  const frame = buildFrame(support, l.w, l.h, l.x, l.y);
  group.add(frame.group);
  group.add(buildSpot(l.x, l.y, frame.outerW, frame.outerH));
  const art = new THREE.Mesh(new THREE.PlaneGeometry(l.w, l.h), new THREE.MeshBasicMaterial({ map: texture }));
  art.position.set(l.x, l.y, frame.artZ);
  group.add(art);
  const cartel = cartelMesh(o);
  cartel.object.position.set(l.cartel.x, l.cartel.y, 0);
  group.add(cartel.object);
  return { group, targets: [art, cartel.mesh, ...frame.solids], cartel: cartel.mesh };
}

// Pupitre blanc en biseau qui porte le cartel incliné sur le socle (largeur du cartel, profondeur posée)
function pupitre(blanc) {
  const a = SOCLE.cartelInclinaison;
  const d = ART.cartelH * Math.cos(a), h = ART.cartelH * Math.sin(a), w = ART.cartelW + 0.02;
  const shape = new THREE.Shape([new THREE.Vector2(d / 2, 0), new THREE.Vector2(-d / 2, 0), new THREE.Vector2(-d / 2, h)]);
  const geo = new THREE.ExtrudeGeometry(shape, { depth: w, bevelEnabled: false }).rotateY(-Math.PI / 2).translate(w / 2, 0, 0);
  return new THREE.Mesh(geo, blanc);
}

// Modèle 3D posé sur le socle, de face (+Z, vers le cartel), reculé pour laisser la place au cartel
async function modeleSurSocle(o, s) {
  try {
    const objet = await loadModel(assetUrl(o.modele));
    objet.scale.setScalar(o.echelle ?? 1); // agrandissement d'exposition (×1,5 pour les chaises, demande de Jordan, 11 déc.)
    const boite = new THREE.Box3().setFromObject(objet);
    const avantMax = s.cartelR - (ART.cartelH * Math.cos(SOCLE.cartelInclinaison)) / 2 - SOCLE.cartelMarge;
    objet.position.set(-(boite.min.x + boite.max.x) / 2, s.h - boite.min.y, Math.min(0, avantMax - boite.max.z));
    return objet;
  } catch (e) {
    console.warn(`Modèle 3D absent ou illisible (${o.modele}) : photo à la place`, e);
    return null;
  }
}

// Objet : modèle 3D (champ « modele »), sinon photo détourée qui tourne vers le visiteur ;
// sur un socle rond et bas (20 cm), cartel incliné sur le bord avant
export async function placeObject(o, pose) {
  const s = socleOf(o);
  const modele = o.modele ? await modeleSurSocle(o, s) : null;
  const group = new THREE.Group();
  group.position.set(pose.x, 0, pose.z);
  group.rotation.y = pose.yaw;
  const blanc = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.9, metalness: 0 }); // socle blanc (demande de Jordan, 10 déc.)
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(s.d / 2, s.d / 2, s.h, 96), blanc);
  plinth.position.y = s.h / 2;
  group.add(plinth);
  let photo = null;
  if (modele) group.add(modele);
  else {
    const { texture, ratio, real } = await loadArtTexture(o);
    const h = o.hauteur ?? 1.1;
    photo = new THREE.Mesh(
      new THREE.PlaneGeometry(h * ratio, h),
      new THREE.MeshBasicMaterial({ map: texture, transparent: real, alphaTest: real ? 0.5 : 0, side: THREE.DoubleSide }),
    );
    photo.position.y = s.h + h / 2;
    group.add(photo);
  }
  const a = SOCLE.cartelInclinaison;
  const lutrin = pupitre(blanc);
  lutrin.position.set(0, s.h, s.cartelR);
  group.add(lutrin);
  const cartel = cartelMesh(o);
  cartel.object.position.set(0, s.h + (ART.cartelH * Math.sin(a)) / 2, s.cartelR);
  cartel.object.rotation.x = -(Math.PI / 2 - a);
  group.add(cartel.object);
  const obstacle = { x: pose.x, z: pose.z, r: s.obstacle };
  const corps = [];
  modele?.traverse((m) => m.isMesh && corps.push(m));
  const targets = [photo ?? corps, cartel.mesh, plinth, lutrin].flat();
  return { group, targets, cartel: cartel.mesh, billboard: photo, obstacle };
}
