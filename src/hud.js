import { CONFIG } from './config.js';
import { sectorCenter, sectorAt, worldToPolar } from './geometry.js';
import { ROOMS } from '../rooms/index.js';

const NS = 'http://www.w3.org/2000/svg';
const SIZE = 180;
const C = SIZE / 2;
const SCALE = 80 / CONFIG.outerRadius;
const IDLE = 'rgba(244, 241, 234, 0.12)';
const ACTIVE = 'rgba(255, 90, 31, 0.6)';
const HERITAGE = 'rgba(255, 90, 31, 0.28)';

const pt = (r, a) => [C + r * Math.sin(a) * SCALE, C - r * Math.cos(a) * SCALE];

function wedge(r0, r1, a0, a1) {
  const [x0, y0] = pt(r1, a0);
  const [x1, y1] = pt(r1, a1);
  const [x2, y2] = pt(r0, a1);
  const [x3, y3] = pt(r0, a0);
  const R1 = r1 * SCALE;
  const R0 = r0 * SCALE;
  return `M${x0} ${y0}A${R1} ${R1} 0 0 1 ${x1} ${y1}L${x2} ${y2}A${R0} ${R0} 0 0 0 ${x3} ${y3}Z`;
}

// Nom du mouvement dans sa part d'anneau, tangent, jamais à l'envers ; sur deux lignes s'il est long
function wedgeLabel(titre, a, r = (CONFIG.innerRadius + CONFIG.outerRadius) / 2) {
  const [x, y] = pt(r, a);
  let deg = (a * 180) / Math.PI;
  const bas = Math.cos(a) < -1e-6; // moitié basse du plan : on retourne le texte
  if (bas) deg += 180;
  const mots = titre.length > 10 ? titre.replace(/^Post/, 'Post- ').split(' ') : [titre];
  const t = el('text', { transform: `translate(${x} ${y}) rotate(${deg})` });
  const h = 6;
  mots.forEach((m, i) => {
    const ts = el('tspan', { x: 0, y: (i - (mots.length - 1) / 2) * h + 1.9 });
    ts.textContent = m;
    t.appendChild(ts);
  });
  return t;
}

function el(name, attrs) {
  const node = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  return node;
}

export function createHud() {
  const nameEl = document.getElementById('room-name');
  const svg = el('svg', { viewBox: `0 0 ${SIZE} ${SIZE}` });
  const wedges = new Map();
  for (const room of ROOMS) {
    const c = sectorCenter(room.sector);
    const path = el('path', {
      d: wedge(CONFIG.innerRadius, CONFIG.outerRadius, c - CONFIG.sectorAngle / 2, c + CONFIG.sectorAngle / 2),
      fill: IDLE, stroke: '#8C8A84', 'stroke-width': 0.5,
    });
    svg.appendChild(path);
    wedges.set(room.sector, path);
  }
  const rotunda = el('circle', { cx: C, cy: C, r: CONFIG.rotundaRadius * SCALE, fill: IDLE, stroke: '#8C8A84', 'stroke-width': 0.5 });
  const dot = el('circle', { cx: C, cy: C, r: 2.5, fill: '#F4F1EA' });
  const labels = el('g', { fill: '#F4F1EA', 'font-family': 'Inter, system-ui, sans-serif', 'font-size': 5.4, 'font-weight': 600, 'text-anchor': 'middle', 'pointer-events': 'none' });
  for (const room of ROOMS) labels.appendChild(wedgeLabel(room.titre, sectorCenter(room.sector)));
  labels.appendChild(wedgeLabel('Today', 0, 0));
  svg.append(rotunda, labels, dot);
  document.getElementById('minimap').appendChild(svg);
  // un nom trop long pour sa part d'anneau est resserré
  const maxW = (CONFIG.innerRadius + CONFIG.outerRadius) / 2 * CONFIG.sectorAngle * SCALE - 2;
  for (const t of labels.querySelectorAll('tspan')) {
    if (t.getComputedTextLength() > maxW) {
      t.setAttribute('textLength', maxW);
      t.setAttribute('lengthAdjust', 'spacingAndGlyphs');
    }
  }

  let current = null;
  let lit = []; // salles allumées par le jeu de la salle 10

  function paint() {
    for (const [sector, path] of wedges) {
      const on = lit.includes(sector);
      path.setAttribute('fill', sector === current ? ACTIVE : on ? HERITAGE : IDLE);
      path.setAttribute('stroke', on ? '#FF5A1F' : '#8C8A84');
      path.setAttribute('stroke-width', on ? 1.5 : 0.5);
      if (on) svg.insertBefore(path, rotunda); // le liseré passe au-dessus des voisins
    }
    rotunda.setAttribute('fill', current === -1 ? ACTIVE : IDLE);
  }

  return {
    update(x, z) {
      const { r } = worldToPolar(x, z);
      const k = r <= CONFIG.rotundaRadius ? -1 : sectorAt(x, z); // dans un passage : nom de la salle
      if (k !== current) {
        current = k;
        lit = [];
        paint();
        const room = ROOMS.find((rm) => rm.sector === k);
        nameEl.textContent = k === -1 ? 'Today · pop-up store' : [room.titre, room.periode].filter(Boolean).join(' · ');
      }
      dot.setAttribute('cx', C + x * SCALE);
      dot.setAttribute('cy', C + z * SCALE);
    },
    highlight(sectors) {
      lit = sectors.slice();
      paint();
    },
  };
}
