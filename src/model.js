// Modèles 3D des objets (.glb, géométrie compressée Draco), chargés à la demande
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader, DRACO_GLTF_CONFIG } from 'three/addons/loaders/DRACOLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

let loader = null;
let environnement = null;

// Matières translucides (« transmission » : le PVC du fauteuil Blow). Pour elles, Three.js redessine toute la
// scène une fois de plus, à chaque image où l'une d'elles est à l'écran, et encore pour le reflet du sol :
// avec les spots et les ombres de la rotonde, ~14 ms de plus par image en plein écran Retina (mesuré le
// 15 déc. : 16 ms dans la rotonde, 2 ms sans le fauteuil, vu au loin par le passage). La vraie translucidité
// n'est gardée que de près ; plus loin, et toujours dans le reflet du sol, une matière pleine de même teinte :
// couleur² × `teinte` (en linéaire ; plus saturée, le reflet blanc de l'environnement éclaircit le reste),
// mesuré à l'écran à 11 m : (223, 59, 54) pour (224, 62, 56) avec la vraie translucidité.
export const TRANSLUCIDE = { distance: 7, teinte: 0.3 };
const translucides = []; // { mesh, mat, transmission, couleur }
const _p = new THREE.Vector3();

function rendreSimple(t, simple) {
  t.mat.transmission = simple ? 0 : t.transmission;
  t.mat.color.copy(t.couleur);
  if (simple) t.mat.color.multiply(t.couleur).multiplyScalar(TRANSLUCIDE.teinte);
}

// tout en matière pleine pendant `fn` (reflet du sol, préparation pour la carte graphique)
export async function translucidesSimples(fn) {
  for (const t of translucides) rendreSimple(t, true);
  try { return await fn(); } finally { for (const t of translucides) rendreSimple(t, false); }
}

// à chaque image : vraie translucidité à moins de TRANSLUCIDE.distance de la caméra
export function majTranslucides(camera, simple = false) {
  for (const t of translucides) {
    rendreSimple(t, simple || !t.mesh.visible || t.mesh.getWorldPosition(_p).distanceTo(camera.position) > TRANSLUCIDE.distance);
  }
}

function gltfLoader() {
  // décodeur Draco copié dans vendor/ (pas de CDN)
  loader ??= new GLTFLoader().setDRACOLoader(new DRACOLoader().setDecoderPath(DRACO_GLTF_CONFIG));
  return loader;
}

// Reflets d'une pièce claire, réservés aux modèles : le PVC transparent paraît terne sans eux.
// La scène n'a pas d'environnement global, pour ne pas changer l'aspect des murs et du sol.
export function setModelEnvironment(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  environnement = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();
}

export async function loadModel(url, { reflets = 1 } = {}) {
  const gltf = await gltfLoader().loadAsync(url);
  const objet = gltf.scene;
  objet.traverse((m) => {
    if (!m.isMesh) return;
    for (const mat of [m.material].flat()) {
      if (environnement) mat.envMap = environnement;
      mat.envMapIntensity = reflets;
      if (mat.transmission > 0) {
        translucides.push({ mesh: m, mat, transmission: mat.transmission, couleur: mat.color.clone() });
      }
    }
  });
  return objet;
}
