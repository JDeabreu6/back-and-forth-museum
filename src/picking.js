// Ce que le visiteur désigne : centre de l'écran en visite, pointeur de la souris en aperçu (?sector=N)
import * as THREE from 'three';

const PORTEE = 7; // mètres

export function createPicker({ camera, scene, canvas, isLocked }) {
  const ray = new THREE.Raycaster();
  ray.far = PORTEE;
  const center = new THREE.Vector2(0, 0);
  const mouse = new THREE.Vector2();
  let mouseIn = false;
  let hovered = null;
  let hit = null;
  const listeners = new Set();

  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    mouseIn = true;
  });
  canvas.addEventListener('mouseleave', () => { mouseIn = false; });

  const pickOf = (obj) => {
    for (let o = obj; o; o = o.parent) if (o.userData.pick) return o.userData.pick;
    return null;
  };
  function setHover(p) {
    if (p === hovered) return;
    hovered?.hover?.userData.setLit?.(false);
    hovered = p;
    hovered?.hover?.userData.setLit?.(true);
    listeners.forEach((fn) => fn(hovered));
  }

  return {
    register(meshes, pick) {
      for (const m of meshes) m.userData.pick = pick;
    },
    update() {
      if (!isLocked() && !mouseIn) { hit = null; setHover(null); return; }
      ray.setFromCamera(isLocked() ? center : mouse, camera);
      // le premier objet touché compte : un mur cache ce qui est derrière lui
      hit = ray.intersectObjects(scene.children, true).find((h) => h.object.visible) ?? null;
      setHover(hit ? pickOf(hit.object) : null);
    },
    get hovered() { return hovered; },
    get hit() { return hit; },
    onHover(fn) { listeners.add(fn); },
  };
}
