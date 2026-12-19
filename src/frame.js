// Mise en scène réaliste d'une œuvre accrochée : encadrement (cadre, toile, écran),
// ombre portée douce, halo de lumière sur le mur et projecteur au plafond
import * as THREE from 'three';
import { FRAMES } from './layout.js';

const textures = {};
function softTexture(kind) {
  if (textures[kind]) return textures[kind];
  const s = 256;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const g = c.getContext('2d');
  if (kind === 'ombre') {
    // rectangle flou : opaque au centre, fondu sur les bords
    g.filter = 'blur(18px)';
    g.fillStyle = '#000';
    g.fillRect(40, 40, s - 80, s - 80);
  } else if (kind === 'halo') {
    const r = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    r.addColorStop(0, 'rgba(255,248,235,1)');
    r.addColorStop(0.55, 'rgba(255,248,235,0.45)');
    r.addColorStop(1, 'rgba(255,248,235,0)');
    g.fillStyle = r;
    g.fillRect(0, 0, s, s);
  } else {
    // reflet du verre : bande diagonale très légère
    const l = g.createLinearGradient(0, 0, s, s);
    l.addColorStop(0, 'rgba(255,255,255,0)');
    l.addColorStop(0.35, 'rgba(255,255,255,0.5)');
    l.addColorStop(0.5, 'rgba(255,255,255,0)');
    l.addColorStop(1, 'rgba(255,255,255,0.15)');
    g.fillStyle = l;
    g.fillRect(0, 0, s, s);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  textures[kind] = t;
  return t;
}

// Tous les cadres sont noirs (demande de Jordan, 10 déc.)
const COULEURS = {
  cadre: { baguette: '#141414', fond: '#FBFBF8', roughness: 0.45, metalness: 0.3 },
  toile: { baguette: '#141414', fond: '#2A2420', roughness: 0.8, metalness: 0 },
  ecran: { baguette: '#0B0B0C', fond: '#000000', roughness: 0.25, metalness: 0.4 },
};

function soft(kind, w, h, { opacity, additive = false }) {
  const m = new THREE.MeshBasicMaterial({
    map: softTexture(kind), transparent: true, opacity, depthWrite: false,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
  });
  return inert(new THREE.Mesh(new THREE.PlaneGeometry(w, h), m));
}

// Décor transparent au viseur : le verre, l'ombre, le halo et le projecteur ne cachent pas l'œuvre
function inert(obj) {
  obj.traverse((o) => { o.raycast = () => {}; });
  return obj;
}

// Encadre une image de w × h centrée en (cx, cy) ; l'image est posée à la profondeur renvoyée (artZ)
export function buildFrame(support, w, h, cx, cy) {
  const f = FRAMES[support];
  const c = COULEURS[support];
  const group = new THREE.Group();
  const W = w + 2 * f.mat;
  const Hh = h + 2 * f.mat;
  const b = f.border;
  const d = f.depth;
  const baguette = new THREE.MeshStandardMaterial({ color: c.baguette, roughness: c.roughness, metalness: c.metalness });
  const solids = [];
  const bar = (bw, bh, x, y) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, d), baguette);
    m.position.set(cx + x, cy + y, d / 2);
    group.add(m);
    solids.push(m);
  };
  bar(W + 2 * b, b, 0, Hh / 2 + b / 2);
  bar(W + 2 * b, b, 0, -Hh / 2 - b / 2);
  bar(b, Hh, -W / 2 - b / 2, 0);
  bar(b, Hh, W / 2 + b / 2, 0);
  // fond (passe-partout blanc, ou dos de la toile, ou dalle de l'écran), en retrait de la baguette
  const fond = new THREE.Mesh(new THREE.BoxGeometry(W, Hh, d - 0.012), new THREE.MeshBasicMaterial({ color: c.fond }));
  fond.position.set(cx, cy, (d - 0.012) / 2);
  group.add(fond);
  solids.push(fond);
  const artZ = d - 0.01;
  if (support === 'cadre') {
    const verre = soft('verre', W, Hh, { opacity: 0.07 });
    verre.position.set(cx, cy, d - 0.003);
    group.add(verre);
  }
  // ombre portée sur le mur, décalée vers le bas (lumière venant du plafond)
  const ombre = soft('ombre', (W + 2 * b) * 1.12 + 0.1, (Hh + 2 * b) * 1.12 + 0.1, { opacity: support === 'ecran' ? 0.35 : 0.28 });
  ombre.position.set(cx, cy - 0.06, 0.004);
  group.add(ombre);
  return { group, solids, artZ, outerW: W + 2 * b, outerH: Hh + 2 * b };
}

// Halo de lumière sur le mur et projecteur au plafond, visant le centre de l'œuvre
export function buildSpot(cx, cy, outerW, outerH, { plafond = 5 } = {}) {
  const group = new THREE.Group();
  const halo = soft('halo', outerW + 1.4, outerH + 1.6, { opacity: 0.16, additive: true });
  halo.position.set(cx, cy + 0.15, 0.002);
  group.add(halo);
  const noir = new THREE.MeshStandardMaterial({ color: '#1A1A1A', roughness: 0.4, metalness: 0.5 });
  const pos = new THREE.Vector3(cx, plafond - 0.45, 1.5);
  const tige = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.3, 8), noir);
  tige.position.set(pos.x, plafond - 0.15, pos.z);
  group.add(tige);
  // embase au plafond, là où sort la tige (demande de Jordan, 10 déc.)
  const embase = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.03, 24), noir);
  embase.position.set(pos.x, plafond - 0.015, pos.z);
  group.add(embase);
  const corps = new THREE.Group();
  corps.position.copy(pos);
  const boite = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.2, 20), noir);
  boite.rotation.x = Math.PI / 2; // axe du cylindre le long de −Z local (vers le mur)
  corps.add(boite);
  const lentille = new THREE.Mesh(new THREE.CircleGeometry(0.05, 20), new THREE.MeshBasicMaterial({ color: '#FFF4DC' }));
  lentille.position.z = -0.101;
  lentille.rotation.y = Math.PI;
  corps.add(lentille);
  corps.lookAt(new THREE.Vector3(cx, cy, 0).sub(pos).multiplyScalar(-1).add(pos)); // −Z local vers l'œuvre
  group.add(corps);
  return inert(group);
}

// Écran autour d'un jeu (dalle tactile) : cadre noir fin et ombre
export function screenBezel(w, h) {
  return buildFrame('ecran', w, h, 0, 0);
}
