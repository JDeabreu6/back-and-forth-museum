// Prépare un objet pour la carte graphique avant qu'il entre dans le champ de vision : shaders
// compilés, images décodées et envoyées (une par image affichée, pour étaler le travail), puis un
// rendu invisible d'un pixel où rien n'est écarté hors champ, qui envoie aussi les formes 3D.
// Sans cela, tout est fait au premier affichage, pile quand l'objet apparaît : l'image saccade.
import * as THREE from 'three';
import { translucidesSimples } from './model.js';

const nextFrame = () => new Promise((r) => requestAnimationFrame(r));
const tiny = new THREE.WebGLRenderTarget(1, 1);

// Une texture par image : les copies (`clone`) partagent l'image de l'original, envoyée une seule fois
function texturesOf(object) {
  const parImage = new Map();
  object.traverse((o) => {
    for (const m of [o.material].flat()) {
      if (!m) continue;
      for (const v of Object.values(m)) if (v?.isTexture && !parImage.has(v.source)) parImage.set(v.source, v);
    }
  });
  return [...parImage.values()];
}

const BUDGET = 8; // ms d'envoi d'images par image affichée

// `object` doit déjà être dans `scene` (ses lumières décident des shaders)
export async function warmUp(renderer, scene, camera, object) {
  await renderer.compileAsync(object, camera, scene);
  // les matières translucides ont deux états (de près, de loin) : les deux sont préparés
  await translucidesSimples(() => renderer.compileAsync(object, camera, scene));
  // plusieurs images par image affichée, tant que le budget n'est pas dépassé (une grande peut le prendre seule)
  let debut = -Infinity;
  for (const t of texturesOf(object)) {
    if (performance.now() - debut > BUDGET) {
      await nextFrame();
      debut = performance.now();
    }
    renderer.initTexture(t);
  }
  await nextFrame();
  const culled = [];
  object.traverse((o) => { if (o.frustumCulled) { culled.push(o); o.frustumCulled = false; } });
  const others = scene.children.filter((c) => c !== object && c.visible && !c.isLight);
  for (const c of others) c.visible = false;
  const shown = object.visible;
  object.visible = true;
  const before = renderer.getRenderTarget();
  renderer.setRenderTarget(tiny);
  renderer.render(scene, camera);
  renderer.setRenderTarget(before);
  object.visible = shown;
  for (const c of others) c.visible = true;
  for (const o of culled) o.frustumCulled = true;
}
