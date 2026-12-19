// Reflets du sol en marbre poli (plan y = 0) : la scène est rendue une seconde fois, retournée
// sous le sol, dans une texture à demi-résolution (le reflet est un peu adouci, comme sur un marbre
// réel) ; le matériau du sol lit cette texture à la position du pixel à l'écran et la mélange à sa
// couleur, plus fort en regard rasant (effet de Fresnel).
import * as THREE from 'three';

export const REFLET = { echelle: 0.5, face: 0.05, rasant: 0.45 };

export function createFloorReflection(renderer, scene, camera, materials) {
  const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType });
  const size = new THREE.Vector2();
  const uniforms = {
    tReflet: { value: target.texture },
    uEcran: { value: new THREE.Vector2(1, 1) },
    uFace: { value: REFLET.face },
    uRasant: { value: REFLET.rasant },
  };
  for (const m of materials) {
    const avant = m.onBeforeCompile; // autre ajout au shader (trame de points du sol de la rotonde)
    m.onBeforeCompile = (shader, r) => {
      avant.call(m, shader, r);
      Object.assign(shader.uniforms, uniforms);
      shader.fragmentShader = shader.fragmentShader
        .replace('void main() {', `uniform sampler2D tReflet;
uniform vec2 uEcran;
uniform float uFace;
uniform float uRasant;
void main() {`)
        .replace('#include <opaque_fragment>', `{
  vec3 reflet = texture2D(tReflet, gl_FragCoord.xy / uEcran).rgb;
  float nv = clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0);
  float f = mix(uFace, uRasant, pow(1.0 - nv, 5.0));
#ifdef TRAME
  f *= 1.0 - trameMat; // points de la rotonde en vinyle mat : pas de reflet
#endif
  outgoingLight = mix(outgoingLight, reflet, f);
}
#include <opaque_fragment>`);
    };
    m.needsUpdate = true;
  }

  return {
    // rendu sans reflet du sol (une capture hors de l'écran, où la texture du reflet ne correspond à rien)
    sans(fn) {
      uniforms.uFace.value = uniforms.uRasant.value = 0;
      try { fn(); } finally { uniforms.uFace.value = REFLET.face; uniforms.uRasant.value = REFLET.rasant; }
    },
    update() {
      renderer.getDrawingBufferSize(size);
      uniforms.uEcran.value.copy(size);
      const w = Math.max(1, Math.round(size.x * REFLET.echelle));
      const h = Math.max(1, Math.round(size.y * REFLET.echelle));
      if (target.width !== w || target.height !== h) target.setSize(w, h);
      // la scène retournée (y → −y) vue par la vraie caméra : le reflet tombe pile sous chaque objet
      for (const m of materials) m.visible = false;
      scene.scale.y = -1;
      scene.updateMatrixWorld();
      renderer.setRenderTarget(target);
      renderer.render(scene, camera);
      renderer.setRenderTarget(null);
      scene.scale.y = 1;
      scene.updateMatrixWorld();
      for (const m of materials) m.visible = true;
    },
  };
}
