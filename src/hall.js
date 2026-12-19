// Hall (secteur 0) : comptoir d'accueil en lattes de bois avec plateau en marbre noir,
// infos du projet en lettrage sur le mur de droite (plan dans hall-layout.js)
import * as THREE from 'three';
import { COMPTOIR, comptoirAngles, surArc, hallObstacles, PROJET, projetPose, WELCOME, TITRE_MUR, PRESENTATION } from './hall-layout.js';
import { disposerMot } from './lettres.js';
import { polarToWorld } from './geometry.js';
import { CONFIG } from './config.js';
import { makeTexture, woodCanvas, blackMarbleCanvas, projectWallCanvas, wallTitleCanvas, wallTextCanvas } from './canvas.js';
import { slot, placeOnSlot } from './layout.js';

const LATTE = { largeur: 0.035, epaisseur: 0.025, pas: 0.058 };
const SOCLE = 0.07; // plinthe en retrait, noire

// Volume en secteur d'anneau (rayons r0 → r1, angles de plan a0 → a1), de y0 à y1
function secteur(r0, r1, a0, a1, y0, y1, material) {
  const n = 48;
  const pts = [];
  for (let i = 0; i <= n; i++) { const p = polarToWorld(r1, a0 + ((a1 - a0) * i) / n); pts.push(new THREE.Vector2(p.x, -p.z)); }
  for (let i = n; i >= 0; i--) { const p = polarToWorld(r0, a0 + ((a1 - a0) * i) / n); pts.push(new THREE.Vector2(p.x, -p.z)); }
  // la forme est dessinée en (x, −z) ; rotateX(−π/2) envoie l'extrusion vers le haut
  const geo = new THREE.ExtrudeGeometry(new THREE.Shape(pts), { depth: y1 - y0, bevelEnabled: false, curveSegments: 1 });
  geo.rotateX(-Math.PI / 2).translate(0, y0, 0);
  return new THREE.Mesh(geo, material);
}

function lettre(l, cap, relief, material) {
  const v = ([x, y]) => new THREE.Vector2((x - l.largeur / 2) * cap, y * cap);
  const shapes = l.formes.map((f) => {
    const sh = new THREE.Shape(f.contour.map(v));
    for (const t of f.trous) sh.holes.push(new THREE.Path(t.map(v)));
    return sh;
  });
  return new THREE.Mesh(new THREE.ExtrudeGeometry(shapes, { depth: relief, bevelEnabled: false, curveSegments: 1 }), material);
}

function comptoir() {
  const { r, profondeur: D, hauteur: H, plateau: P } = COMPTOIR;
  const [a0, a1] = comptoirAngles();
  const g = new THREE.Group();
  const e = LATTE.epaisseur;
  const R0 = r - D / 2, R1 = r + D / 2; // faces arrière (côté mur) et avant (côté entrée)
  const hCorps = H - P;

  const bois = makeTexture(woodCanvas());
  bois.wrapS = bois.wrapT = THREE.RepeatWrapping;
  bois.repeat.set(0.12, 1);
  const boisMat = new THREE.MeshStandardMaterial({ map: bois, roughness: 0.65, metalness: 0 });

  const dA = (m, rr) => m / rr; // marge en mètres → angle
  g.add(secteur(R0 + 0.04, R1 - 0.04, a0 + dA(0.04, r), a1 - dA(0.04, r), 0, SOCLE, new THREE.MeshStandardMaterial({ color: '#111111', roughness: 0.6 })));
  g.add(secteur(R0 + e, R1 - e, a0 + dA(e, r), a1 - dA(e, r), SOCLE, hCorps, new THREE.MeshStandardMaterial({ color: '#2E2119', roughness: 0.9 })));

  // lattes verticales : façade et dos suivent l'arc, les deux bouts sont droits
  const hLatte = hCorps - SOCLE;
  const places = []; // [x, z, lacet]
  for (const [rr, cote] of [[R1 - e / 2, 1], [R0 + e / 2, -1]]) {
    const n = Math.floor((rr * (a1 - a0) - LATTE.largeur) / LATTE.pas) + 1;
    const span = ((n - 1) * LATTE.pas) / rr;
    for (let i = 0; i < n; i++) {
      const a = (a0 + a1) / 2 - span / 2 + (i * LATTE.pas) / rr;
      const p = polarToWorld(rr, a);
      places.push([p.x, p.z, Math.atan2(cote * Math.sin(a), -cote * Math.cos(a))]);
    }
  }
  for (const a of [a0 + dA(e / 2, r), a1 - dA(e / 2, r)]) {
    const n = Math.floor((D - 2 * e) / LATTE.pas);
    for (let i = 0; i < n; i++) {
      const p = polarToWorld(R0 + e + LATTE.pas * (i + 0.5) + ((D - 2 * e) - n * LATTE.pas) / 2, a);
      places.push([p.x, p.z, Math.atan2(Math.cos(a), Math.sin(a))]);
    }
  }
  const lattes = new THREE.InstancedMesh(new THREE.BoxGeometry(LATTE.largeur, hLatte, e), boisMat, places.length);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  const un = new THREE.Vector3(1, 1, 1);
  places.forEach(([x, z, yaw], i) => {
    q.setFromAxisAngle(up, yaw);
    m.compose(new THREE.Vector3(x, SOCLE + hLatte / 2, z), q, un);
    lattes.setMatrixAt(i, m);
  });
  lattes.instanceMatrix.needsUpdate = true;
  g.add(lattes);

  // plateau en marbre noir, qui déborde un peu (UV en mètres : l'image couvre 3,5 × 0,9 m)
  const marbre = makeTexture(blackMarbleCanvas());
  marbre.wrapS = marbre.wrapT = THREE.MirroredRepeatWrapping;
  marbre.repeat.set(1 / 3.5, 1 / 0.9);
  g.add(secteur(R0 - 0.04, R1 + 0.04, a0 - dA(0.04, r), a1 + dA(0.04, r), hCorps, H,
    new THREE.MeshStandardMaterial({ map: marbre, roughness: 0.18, metalness: 0.05 })));

  // WELCOME en lettres de bois noir, collées sur les lattes de la façade
  const noir = new THREE.MeshStandardMaterial({ map: bois, color: '#3A3632', roughness: 0.55, metalness: 0 });
  const mot = disposerMot(WELCOME.mot);
  for (const l of mot.lettres) {
    const p = surArc(R1, l.centre * WELCOME.capitale);
    const L = lettre(l, WELCOME.capitale, WELCOME.relief, noir);
    L.position.set(p.x, WELCOME.y, p.z);
    L.rotation.y = Math.PI - p.a; // x local vers la droite (vu de l'entrée), z local vers l'extérieur
    g.add(L);
  }

  // quelques objets d'accueil : pile de plans du musée, petite lampe
  const pp = surArc(r + 0.05, -1.0);
  const plans = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.03, 0.3), new THREE.MeshStandardMaterial({ color: '#F4F1EA', roughness: 0.9 }));
  plans.position.set(pp.x, H + 0.015, pp.z);
  plans.rotation.y = Math.PI - pp.a + 0.12;
  const pl = surArc(r - 0.15, 1.25);
  const pied = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.06, 0.32, 16), new THREE.MeshStandardMaterial({ color: '#111111', roughness: 0.4 }));
  pied.position.set(pl.x, H + 0.16, pl.z);
  const abat = new THREE.Mesh(new THREE.SphereGeometry(0.09, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#111111', roughness: 0.4, side: THREE.DoubleSide }));
  abat.position.set(pl.x, H + 0.32, pl.z);
  const ampoule = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 8), new THREE.MeshBasicMaterial({ color: '#FFF3D6' }));
  ampoule.position.set(pl.x, H + 0.31, pl.z);
  g.add(plans, pied, abat, ampoule);
  return g;
}

function panneauProjet() {
  const p = projetPose();
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(PROJET.largeur, PROJET.hauteur),
    new THREE.MeshBasicMaterial({ map: makeTexture(projectWallCanvas(PROJET)), transparent: true, depthWrite: false }),
  );
  mesh.position.set(p.x, p.y, p.z);
  mesh.rotation.y = p.yaw;
  mesh.renderOrder = 1;
  return mesh;
}

// Nom du musée et sous-titre collés au mur intérieur, courbe : un morceau de cylindre de même rayon (comme les textes de salle)
function titreMur() {
  const { largeur: w, hauteur: h } = TITRE_MUR;
  const R = CONFIG.innerRadius + 0.004;
  const geo = new THREE.CylinderGeometry(R, R, h, 64, 1, true, Math.PI - COMPTOIR.a - w / (2 * R), w / R);
  const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: makeTexture(wallTitleCanvas(TITRE_MUR.texte, w / h, TITRE_MUR)), transparent: true, depthWrite: false }));
  mesh.position.y = TITRE_MUR.y;
  mesh.renderOrder = 1;
  return mesh;
}

// Texte de présentation, en lettrage sur le mur de gauche (à côté de la porte de la salle 1), lisible au clic
function presentation() {
  const s = slot(0, 'radial-out-outer');
  const w = s.maxW, h = Math.min(s.maxH, w * 1.2);
  const canvas = wallTextCanvas(PRESENTATION, 1024, Math.round((1024 * h) / w), { fond: null });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: makeTexture(canvas), transparent: true }));
  const pose = placeOnSlot(s, w);
  mesh.position.set(pose.x, Math.max(1.75, h / 2 + 0.5), pose.z);
  mesh.rotation.y = pose.yaw;
  return mesh;
}

// À appeler après document.fonts.ready (les panneaux sont des textures de texte)
export function buildHall({ register } = {}) {
  const group = new THREE.Group();
  const texte = presentation();
  group.add(comptoir(), titreMur(), panneauProjet(), texte);
  register?.([texte], { kind: 'texte', content: PRESENTATION });
  return { group, obstacles: hallObstacles() };
}
