export const CONFIG = {
  sectorCount: 11,
  sectorAngle: (2 * Math.PI) / 11,
  hallAngle: Math.PI,
  rotundaRadius: 12,
  innerRadius: 14,
  outerRadius: 22,
  wallHeight: 5,
  wallThickness: 0.3,
  doorWidth: 3,
  doorHeight: 3,
  playerRadius: 0.4,
  eyeHeight: 1.65,
  moveSpeed: 4,
  passageSectors: [2, 5, 8, 10],
  closedDoors: [10], // mur radial plein après ce secteur : pas de porte entre la salle 10 et le hall
};
