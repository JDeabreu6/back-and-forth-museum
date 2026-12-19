import * as THREE from 'three';
import { buildRing, reflectiveMaterials } from './ring.js';
import { createFloorReflection } from './reflection.js';
import { setModelEnvironment, majTranslucides } from './model.js';
import { sectorPose, sectorAt } from './geometry.js';
import { createControls } from './controls.js';
import { CONFIG } from './config.js';
import { createHud } from './hud.js';
import { createPicker } from './picking.js';
import { createCartelPanel } from './cartel.js';
import { createRoomLoader } from './room-loader.js';
import { warmUp } from './warmup.js';
import { fontsReady } from './canvas.js';
import { buildStore, refleterRotonde } from './store.js';
import { buildHall } from './hall.js';
import { ARRIVEE } from './hall-layout.js';
import { setObstacles } from './collision.js';
import { animerTrameComptoir } from './trame.js';
import today from '../rooms/today.js';

const params = new URLSearchParams(location.search);
const preview = params.has('sector');
const canvas = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
// ombres : seuls les spots des niches de la rotonde en font, celles des meubles (store.js). La scène ne bouge
// pas : elles sont calculées une fois, quand tout est prêt (plus bas), pas à chaque image
renderer.shadowMap.enabled = true;
renderer.shadowMap.autoUpdate = false;
setModelEnvironment(renderer);
// translucidité (fauteuil Blow, de près) calculée à demi-résolution : même aspect, ~35 % de temps en moins
renderer.transmissionResolutionScale = 0.5;
const scene = new THREE.Scene();
scene.background = new THREE.Color('#111111');
const camera = new THREE.PerspectiveCamera(70, 1, 0.1, 80);

// Intensités calibrées (6 déc.), ambiance baissée le 7 déc. : le mur blanc paraît blanc cassé (~#F0),
// pour que les halos des projecteurs se voient autour des œuvres
scene.add(new THREE.AmbientLight(0xffffff, 2.55));
scene.add(new THREE.HemisphereLight(0xffffff, 0x888888, 0.2));
const sun = new THREE.DirectionalLight(0xffffff, 0.25);
sun.position.set(6, 12, 4);
scene.add(sun);
const ring = buildRing();
scene.add(ring);

// Dans le hall : la pose d'arrivée choisie par Jordan ; ailleurs, au milieu du couloir, face au sens de la visite
function placeCamera(k) {
  const pose = k === 0 ? ARRIVEE : sectorPose(k);
  camera.position.set(pose.x, CONFIG.eyeHeight, pose.z);
  camera.rotation.order = 'YXZ';
  camera.rotation.set(pose.pitch ?? 0, pose.yaw, 0);
}
placeCamera(Math.min(10, Math.max(0, parseInt(params.get('sector')) || 0)));

const home = document.getElementById('home');
const enter = document.getElementById('enter');
const hudEl = document.getElementById('hud');
const cross = document.getElementById('crosshair');
const hint = document.getElementById('pick-hint');
const controls = createControls(camera, canvas);
const hud = createHud();
const picker = createPicker({ camera, scene, canvas, isLocked: () => controls.isLocked });
const panel = createCartelPanel();
let reading = false; // panneau ouvert : la sortie du pointer lock ne doit pas ramener l'accueil

function showHome() {
  home.hidden = false;
  enter.textContent = 'Reprendre';
}

enter.addEventListener('click', () => controls.lock());
controls.on('lock', () => { home.hidden = true; hudEl.hidden = false; hudEl.classList.add('verrou'); });
controls.on('unlock', () => { hudEl.classList.remove('verrou'); if (!reading && !preview) showHome(); });
if (preview) { home.hidden = true; hudEl.hidden = false; }

const HINTS = { oeuvre: 'Clic : ouvrir le cartel', texte: 'Clic : lire', jeu: 'Clic : jouer' };
picker.onHover((p) => {
  cross.classList.toggle('actif', !!p);
  hint.textContent = p ? HINTS[p.kind] : '';
});

function openPanel(content) {
  reading = true;
  panel.open(content);
  if (controls.isLocked) controls.unlock();
}
panel.onClose((how) => {
  reading = false;
  if (preview) return;
  if (how === 'echap') { showHome(); return; }
  controls.lock().then((ok) => { if (!ok) showHome(); });
});

// Clic sur ce qui est visé ; renvoie false s'il n'y avait rien à activer
function activate() {
  const p = picker.hovered;
  if (!p) return false;
  if (p.onClick) p.onClick(picker.hit);
  else if (p.content) openPanel(p.content);
  return true;
}
canvas.addEventListener('mousedown', (e) => {
  if (e.button !== 0) return;
  if (controls.isLocked) activate();
  else if (preview && !activate()) controls.lock();
});

await fontsReady();
const store = await buildStore(today, { register: picker.register });
scene.add(store.group);
setObstacles(store.obstacles, 'boutique');
const hall = buildHall({ register: picker.register });
scene.add(hall.group);
setObstacles(hall.obstacles, 'hall');
const rooms = createRoomLoader({ scene, ring, register: picker.register, hud, renderer, camera });

const currentSector = (x, z) => (Math.hypot(x, z) <= CONFIG.rotundaRadius ? -1 : sectorAt(x, z));

const reflet = createFloorReflection(renderer, scene, camera, reflectiveMaterials);

function resize() {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();
// l'anneau, le hall et la rotonde sont préparés pour la carte graphique pendant l'écran d'accueil
for (const o of [ring, hall.group, store.group]) await warmUp(renderer, scene, camera, o);
// le comptoir chromé reflète la rotonde, une fois qu'elle est prête (store.js)
refleterRotonde(renderer, scene, store, reflet);
// ombres des meubles sous les spots : calculées une fois, au premier rendu normal de la boucle (pas pendant le
// rendu du reflet du sol, qui retourne la scène : les ombres seraient celles d'une scène à l'envers)
let ombresCalculees = false;

if (params.has('debug')) {
  window.__musee = {
    camera, controls, picker, panel, rooms, scene, ring, activate, renderer, store, reflet,
    regarder(x, z, yaw, pitch = 0) {
      camera.position.set(x, CONFIG.eyeHeight, z);
      camera.rotation.set(pitch, yaw, 0);
    },
  };
}

const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.05);
  controls.update(dt);
  animerTrameComptoir(dt); // bandeau animé de la façade du comptoir
  const { x, z } = camera.position;
  hud.update(x, z);
  rooms.update(currentSector(x, z), camera);
  if (!panel.isOpen) picker.update();
  majTranslucides(camera, true); // le reflet du sol, adouci, se contente de la matière pleine
  reflet.update();
  majTranslucides(camera);
  if (!ombresCalculees) renderer.shadowMap.needsUpdate = ombresCalculees = true;
  renderer.render(scene, camera);
});
