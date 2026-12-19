// Charge les salles avant qu'on les voie, et ne dessine que celles qu'on peut voir.
// Une salle est construite cachée, puis préparée pour la carte graphique (`warmUp`) avant d'être
// montrée : elle arrive à l'écran sans à-coup. Les salles sont préparées une à une, la plus proche
// d'abord, avec une marge : celles qu'on verra au prochain pas (`roomsToPrepare`).
// Les salles déjà chargées restent en mémoire ; celles qu'on ne peut pas voir d'où l'on est sont
// cachées (ni dessinées, ni reflétées dans le sol).
import { ROOMS } from '../rooms/index.js';
import { roomsToPrepare, roomsVisible } from './layout.js';
import { buildRoom } from './room.js';
import { setObstacles } from './collision.js';
import { warmUp } from './warmup.js';

export function createRoomLoader({ scene, ring, register, hud, renderer, camera }) {
  const withData = ROOMS.filter((r) => r.fichier);
  const sectors = withData.map((r) => r.sector);
  const state = new Map(); // secteur → {} pendant le chargement, puis { group, obstacles, billboards }
  let queue = [];
  let busy = false;
  let visible = new Set();

  async function load(entry) {
    state.set(entry.sector, {});
    try {
      const { default: room } = await import(`../rooms/${entry.fichier}`);
      const built = await buildRoom(room, { ring, register, hud });
      built.group.visible = false;
      scene.add(built.group);
      await warmUp(renderer, scene, camera, built.group);
      built.group.visible = visible.has(entry.sector);
      state.set(entry.sector, built);
      setObstacles([...state.values()].flatMap((s) => s.obstacles ?? []));
    } catch (err) {
      console.error(`Salle ${entry.id} : chargement impossible`, err);
    }
  }

  // une salle à la fois, la plus proche d'abord : le travail est étalé, la salle voisine passe en tête
  async function pump() {
    if (busy) return;
    busy = true;
    while (queue.length) {
      const k = queue.shift();
      if (!state.has(k)) await load(withData.find((r) => r.sector === k));
    }
    busy = false;
  }

  let last = null;
  return {
    update(current, cam) {
      if (current !== last) {
        last = current;
        visible = new Set(roomsVisible(current, sectors));
        for (const [k, s] of state) if (s.group) s.group.visible = visible.has(k);
        queue = roomsToPrepare(current, sectors).filter((k) => !state.has(k));
        pump();
      }
      // les photos détourées des objets restent tournées vers le visiteur
      for (const k of visible) {
        for (const b of state.get(k)?.billboards ?? []) {
          const p = b.parent;
          b.rotation.y = Math.atan2(cam.position.x - p.position.x, cam.position.z - p.position.z) - p.rotation.y;
        }
      }
    },
    get loaded() {
      return [...state.entries()].filter(([, s]) => s.group).map(([k]) => k);
    },
    get shown() {
      return [...state.entries()].filter(([, s]) => s.group?.visible).map(([k]) => k);
    },
  };
}
