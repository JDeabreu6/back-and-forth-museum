// Trame de points de la rotonde : le dessin en gris (noir = gros points, blanc = aucun) est lu au centre de
// chaque point, et le shader trace des points ronds et nets à toute distance, au sol comme au mur.
import * as THREE from 'three';
import { CONFIG } from './config.js';
import { COTE, pasTrame, densiteEssai } from './trame-layout.js';
import { niches } from './store-layout.js';
import { assetUrl } from './artwork.js';
import { makeTexture } from './canvas.js';

const VINYLE = { rugosite: 0.85 }; // les points : vinyle mat (demande de Jordan, 13 déc.)
const TAILLE = 2048; // px : 17 mm par pixel, largement assez pour une valeur par point
const canvas = document.createElement('canvas');
canvas.width = canvas.height = TAILLE;
const texture = makeTexture(canvas);
texture.colorSpace = THREE.NoColorSpace; // des valeurs de gris, pas une couleur
texture.generateMipmaps = false;
texture.minFilter = THREE.LinearFilter;

const uniforms = {
  tTrame: { value: texture },
  uTramePas: { value: 1 },
  uTrameCouleur: { value: new THREE.Color() },
};

// Ajoute la trame à un matériau ; `lieu` : 'sol' ou 'mur'
export function avecTrame(material, lieu) {
  const mur = lieu === 'mur';
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vTrame;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvTrame = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec3 vTrame;
uniform sampler2D tTrame;
uniform float uTramePas;
uniform vec3 uTrameCouleur;
#define TRAME
float trameMat = 0.0; // 1 sur un point : vinyle mat, sans reflet`)
      // formules : centrePoint et dansImage (trame-layout.js) ; abs(y) : les reflets rendent la scène retournée
      .replace('#include <color_fragment>', `#include <color_fragment>
{
  const float RR = ${CONFIG.rotundaRadius.toFixed(4)};
  float v = ${mur ? 'abs(vTrame.y) / RR' : 'log(max(length(vTrame.xz), 0.01) / RR)'} / uTramePas;
  float u = atan(vTrame.x, -vTrame.z) / uTramePas;
  vec2 centre = floor(vec2(u, v)) + 0.5;
  float a = centre.x * uTramePas;
  float R = RR * ${mur ? '(1.0 + centre.y * uTramePas)' : 'exp(centre.y * uTramePas)'};
  vec4 gris = textureLod(tTrame, 0.5 + R * vec2(sin(a), cos(a)) / ${COTE.toFixed(4)}, 0.0);
  float densite = 1.0 - gris.r;
  float rayon = 0.5 * sqrt(densite) * step(0.02, densite);
  float px = max(fwidth(v), 1e-4);
  float plein = 1.0 - smoothstep(rayon - px * 0.7, rayon + px * 0.7, length(vec2(u, v) - centre));
  // trop loin pour distinguer les points : leur teinte moyenne, sans scintillement
  float masque = mix(plein * step(0.001, rayon), PI * rayon * rayon, smoothstep(0.35, 0.9, px));
  diffuseColor.rgb = mix(diffuseColor.rgb, uTrameCouleur, masque);
  trameMat = masque;
}`)
      // points en vinyle mat (adhésif de sol, comme les marquages des terrains de basket) : diffus, sans reflet
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
roughnessFactor = mix(roughnessFactor, ${VINYLE.rugosite.toFixed(2)}, trameMat);`)
      // l'éclat du sol blanc (store-layout.js) ne s'applique pas au vinyle
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= 1.0 - trameMat;');
  };
  material.customProgramCacheKey = () => `trame-${lieu}`;
  return material;
}

function dessinEssai() {
  const n = 512;
  const c = document.createElement('canvas');
  c.width = c.height = n;
  const g = c.getContext('2d');
  const img = g.createImageData(n, n);
  const axe = niches().find((x) => x.signature).a;
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) / n - 0.5) * COTE, z = ((j + 0.5) / n - 0.5) * COTE;
      const k = 4 * (j * n + i);
      img.data[k] = img.data[k + 1] = img.data[k + 2] = 255 * (1 - densiteEssai(Math.hypot(x, z), Math.atan2(x, -z), axe));
      img.data[k + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  return c;
}

// Trame de la façade du comptoir caisse (dessin de Jordan sur le gabarit docs/boutique/gabarit-trame-comptoir-1-10.svg) :
// façade dépliée vue de l'extérieur, x = ((axe − a) mod 2π) / 2π, y de bas (plinthe) en haut (plateau).
// Points en grille : `colonnes` sur le tour, rangées au même pas sur la hauteur.
const comptoir = {
  tComptoir: { value: null },
  uComptoir: { value: new THREE.Vector4() }, // colonnes, rangées, bas, hauteur
  uComptoirAxe: { value: 0 },
  tLogo: { value: null },
  uLogo: { value: new THREE.Vector4() }, // nombre de logos sur le tour, largeur et hauteur du logo (m), tour de la façade (m)
  uTrameCouleur: uniforms.uTrameCouleur,
};
let vitesseComptoir = 0; // rad/s (réglage `defilement`, m/s le long de la façade)

// Fait tourner le motif du comptoir comme un bandeau animé (appelée à chaque image par main.js).
// Le motif glisse en entier : la grille de points et le dessin avancent ensemble, sans à-coups.
export function animerTrameComptoir(dt) {
  if (!vitesseComptoir) return;
  comptoir.uComptoirAxe.value = (comptoir.uComptoirAxe.value + vitesseComptoir * dt) % (2 * Math.PI);
}

export function avecTrameComptoir(material) {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, comptoir);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vTrame;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvTrame = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec3 vTrame;
uniform sampler2D tComptoir;
uniform vec4 uComptoir;
uniform float uComptoirAxe;
uniform sampler2D tLogo;
uniform vec4 uLogo;
uniform vec3 uTrameCouleur;
float trameMat = 0.0;`)
      // abs(y) : les reflets du sol rendent la scène retournée
      .replace('#include <color_fragment>', `#include <color_fragment>
if (uComptoir.x > 0.0) {
  float t = mod(uComptoirAxe - atan(vTrame.x, -vTrame.z), 2.0 * PI) / (2.0 * PI);
  vec2 uv = vec2(t * uComptoir.x, (abs(vTrame.y) - uComptoir.z) / uComptoir.w * uComptoir.y);
  vec2 centre = floor(uv) + 0.5;
  vec4 gris = textureLod(tComptoir, vec2(centre.x / uComptoir.x, centre.y / uComptoir.y), 0.0);
  float densite = 1.0 - dot(gris.rgb, vec3(0.299, 0.587, 0.114));
  float rayon = 0.5 * sqrt(densite) * step(0.02, densite);
  float px = max(max(fwidth(uv.x), fwidth(uv.y)), 1e-4);
  float plein = 1.0 - smoothstep(rayon - px * 0.7, rayon + px * 0.7, length(uv - centre));
  float masque = mix(plein * step(0.001, rayon), PI * rayon * rayon, smoothstep(0.35, 0.9, px));
  diffuseColor.rgb = mix(diffuseColor.rgb, uTrameCouleur, masque);
  trameMat = masque;
  if (uLogo.x > 0.0) { // logo en boucle : une case par logo sur le tour, logo centré dans sa case
    float sM = t * uLogo.w;                    // position le long de la façade (m), vue de l'extérieur
    float pas = uLogo.w / uLogo.x;
    vec2 lc = vec2(sM / uLogo.y, (abs(vTrame.y) - uComptoir.z - (uComptoir.w - uLogo.z) * 0.5) / uLogo.z);
    vec2 lu = vec2((mod(sM, pas) - (pas - uLogo.y) * 0.5) / uLogo.y, lc.y);
    if (lu.x >= 0.0 && lu.x <= 1.0 && lu.y >= 0.0 && lu.y <= 1.0) {
      float a = textureGrad(tLogo, lu, dFdx(lc), dFdy(lc)).a;
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.0), a);
      trameMat = max(trameMat, a);
    }
  }
}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
roughnessFactor = mix(roughnessFactor, ${VINYLE.rugosite.toFixed(2)}, trameMat);`);
  };
  material.customProgramCacheKey = () => 'trame-comptoir';
  return material;
}

// Logo ou texte en boucle sur la façade du comptoir : `canvas` (dessiné par store.js), `reglage` = { hauteur,
// espace } (m) ou { hauteur, fois } (nombre de répétitions sur le tour, régulièrement espacées)
export function logoComptoir(canvas, reglage, rayon) {
  if (!canvas || !reglage) return;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const tour = 2 * Math.PI * rayon;
  const largeur = reglage.hauteur * (canvas.width / canvas.height);
  comptoir.tLogo.value = tex;
  const fois = reglage.fois ?? Math.max(1, Math.round(tour / (largeur + reglage.espace)));
  comptoir.uLogo.value.set(fois, largeur, reglage.hauteur, tour);
}

// `zone` : { axe, bas, hauteur } de la façade (store.js). Sans réglage ou image illisible : pas de points
export async function chargerTrameComptoir(reglage, zone) {
  if (!reglage) return;
  try {
    const tex = await new THREE.TextureLoader().loadAsync(assetUrl(reglage.image));
    tex.colorSpace = THREE.NoColorSpace;
    tex.generateMipmaps = false;
    tex.minFilter = THREE.LinearFilter;
    tex.wrapS = THREE.RepeatWrapping;
    comptoir.tComptoir.value = tex;
    const rangees = Math.max(1, Math.round((zone.hauteur * reglage.colonnes) / (2 * Math.PI * zone.rayon)));
    comptoir.uComptoir.value.set(reglage.colonnes, rangees, zone.bas, zone.hauteur);
    comptoir.uComptoirAxe.value = zone.axe;
    vitesseComptoir = (reglage.defilement ?? 0) / zone.rayon;
  } catch {
    console.warn('Trame du comptoir introuvable :', reglage.image);
  }
}

// Réglages : rooms/today.js (trame). Sans image, ou si elle est illisible : motif d'essai
export async function chargerTrame({ image, colonnes, couleur }) {
  uniforms.uTramePas.value = pasTrame(colonnes);
  uniforms.uTrameCouleur.value.set(couleur);
  let source = null;
  if (image) {
    try {
      source = await new THREE.ImageLoader().loadAsync(assetUrl(image));
    } catch {
      console.warn('Trame introuvable, motif d’essai à la place :', image);
    }
  }
  const g = canvas.getContext('2d');
  g.fillStyle = '#FFFFFF';
  g.fillRect(0, 0, TAILLE, TAILLE);
  g.filter = 'grayscale(1)';
  g.drawImage(source ?? dessinEssai(), 0, 0, TAILLE, TAILLE);
  g.filter = 'none';
  texture.needsUpdate = true;
}
