// Élément interactif d'une salle : un jeu du registre dessiné sur canvas, qui réagit au clic (UV)
import * as THREE from 'three';
import { GAMES } from './games/index.js';
import { toyHeader } from './draw.js';
import { makeTexture } from './canvas.js';
import { toyPoint } from './toys.js';
import { placeOnSlot, FRAMES } from './layout.js';
import { screenBezel } from './frame.js';

const W = 1024;
const BAND = 176;
const H = W + BAND;

export function buildInteractive(def, slotDef, { onHighlight = () => {} } = {}) {
  const game = GAMES[def.type];
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const g = canvas.getContext('2d');
  const model = game.model(def);
  const texture = makeTexture(canvas);
  function draw() {
    g.clearRect(0, 0, W, H);
    toyHeader(g, W, BAND, def.titre, def.consigne);
    g.save();
    g.translate(0, BAND);
    g.beginPath();
    g.rect(0, 0, W, W);
    g.clip();
    game.draw(g, W, model, def);
    g.restore();
    texture.needsUpdate = true;
  }
  draw();
  const b = FRAMES.ecran.border;
  const w = Math.min(slotDef.maxW - 2 * b, ((slotDef.maxH - 2 * b) * W) / H);
  const h = (w * H) / W;
  const pose = placeOnSlot(slotDef, w + 2 * b);
  // écran tactile : dalle noire à bord fin, le jeu affiché dessus
  const ecran = new THREE.Group();
  ecran.position.set(pose.x, Math.max(1.6, h / 2 + 0.5), pose.z);
  ecran.rotation.y = pose.yaw;
  const bezel = screenBezel(w, h);
  ecran.add(bezel.group);
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: texture }));
  mesh.position.z = bezel.artZ;
  ecran.add(mesh);
  return {
    mesh,
    object: ecran,
    model,
    click(uv) {
      const p = toyPoint(uv.x, uv.y, BAND / H);
      if (!p || !model.click(p.x, p.y)) return false;
      draw();
      if ('highlight' in model) onHighlight(model.highlight);
      return true;
    },
  };
}
