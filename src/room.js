// Construit une salle complète à partir de son fichier de données
import * as THREE from 'three';
import { slot, placeOnSlot, objectPose, outerSlots, centerObjectPose, socleOf, wallPlan, textAndGameSlots } from './layout.js';
import { CONFIG } from './config.js';
import { hangArtwork, placeObject, assetUrl } from './artwork.js';
import { buildInteractive } from './interactive.js';
import { wallTextCanvas, makeTexture } from './canvas.js';
import { applySkin } from './skin.js';
import { oeuvrePanel, roomWallText, guestWallText } from './content.js';

function textPanel(content, slotDef) {
  const w = slotDef.maxW;
  const h = Math.min(slotDef.maxH, w * 1.2);
  const canvas = wallTextCanvas(content, 1024, Math.round((1024 * h) / w), { fond: null });
  const material = new THREE.MeshBasicMaterial({ map: makeTexture(canvas), transparent: true });
  const y = Math.max(1.75, h / 2 + 0.5);
  if (slotDef.wall === 'inner') {
    // lettrage collé au mur intérieur, qui est courbe : un morceau de cylindre de même rayon
    // (angle de plan a ↔ angle du cylindre π − a ; u croît vers la droite vu depuis la salle)
    const R = CONFIG.innerRadius + 0.004;
    const geo = new THREE.CylinderGeometry(R, R, h, 48, 1, true, Math.PI - slotDef.a - w / (2 * R), w / R);
    const mesh = new THREE.Mesh(geo, material);
    mesh.position.y = y;
    return mesh;
  }
  const pose = placeOnSlot(slotDef, w);
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material);
  mesh.position.set(pose.x, y, pose.z);
  mesh.rotation.y = pose.yaw;
  return mesh;
}

export async function buildRoom(room, { ring, register, hud }) {
  const group = new THREE.Group();
  group.name = `salle-${room.id}`;
  const obstacles = [];
  const billboards = [];
  const k = room.sector;
  if (room.mode !== 'galerie') applySkin(ring, room, group);

  // s : emplacement (nom ou définition) d'une œuvre accrochée, ou pose du socle d'un objet
  const hang = async (o, s) => {
    const def = typeof s === 'string' ? slot(k, s) : s;
    const p = o.type === 'objet' ? await placeObject(o, def.yaw !== undefined ? def : objectPose(def)) : await hangArtwork(o, def);
    group.add(p.group);
    if (p.obstacle) obstacles.push(p.obstacle);
    if (p.billboard) billboards.push(p.billboard);
    register(p.targets, { kind: 'oeuvre', hover: p.cartel, content: oeuvrePanel(o, assetUrl(o.image)) });
  };
  const text = (content, slotName) => {
    const mesh = textPanel(content, slot(k, slotName));
    group.add(mesh);
    register([mesh], { kind: 'texte', content });
  };

  // œuvres accrochées au mur extérieur (avec celle de l'invité s'il reste une place) ; objets sur socle au centre
  const { mur, inviteAuMur } = wallPlan(room);
  const objets = room.oeuvres.filter((o) => o.type === 'objet');
  const places = mur.length ? outerSlots(k, mur.length) : [];
  await Promise.all([
    ...mur.map((o, i) => hang(o, places[i])),
    ...objets.map((o, i) => hang(o, centerObjectPose(k, i, objets.length, socleOf(o).obstacle))),
  ]);
  const place = textAndGameSlots(k);
  text(roomWallText(room), place.texte);
  if (room.invite) {
    if (!inviteAuMur) await hang(room.invite.oeuvre, 'radial-out-outer');
    text(guestWallText(room), 'radial-out-inner');
  }
  const toy = buildInteractive(room.interactif, slot(k, place.jeu), { onHighlight: (s) => hud?.highlight(s) });
  group.add(toy.object);
  register([toy.mesh], { kind: 'jeu', onClick: (hit) => hit?.uv && toy.click(hit.uv) });
  return { group, obstacles, billboards };
}
