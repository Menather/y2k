export interface Tile { id: number; x: number; y: number; width: number; height: number }

/**
 * Range des fichiers dans un rectangle, chacun avec une surface à la mesure de son poids, en gardant des cases
 * proches du carré : on remplit rangée après rangée le long du petit côté, tant que cela n'allonge pas les cases.
 */
export function treemap(items: readonly { id: number; weight: number }[], width: number, height: number): Tile[] {
  const sorted = [...items].sort((a, b) => b.weight - a.weight || a.id - b.id);
  const scale = (width * height) / sorted.reduce((sum, { weight }) => sum + weight, 0);
  const tiles: Tile[] = [];
  let [x, y, w, h] = [0, 0, width, height];
  let at = 0;
  while (at < sorted.length) {
    const side = Math.min(w, h);
    let end = at + 1;
    let area = sorted[at].weight * scale;
    let worst = stretch(sorted[at].weight * scale, sorted[at].weight * scale, area, side);
    while (end < sorted.length) {
      const next = sorted[end].weight * scale;
      const longer = stretch(sorted[at].weight * scale, next, area + next, side);
      if (longer > worst) break;
      worst = longer;
      area += next;
      end++;
    }
    const thickness = area / side;
    let along = 0;
    for (const { id, weight } of sorted.slice(at, end)) {
      const length = (weight * scale) / thickness;
      tiles.push(w >= h ? { id, x, y: y + along, width: thickness, height: length } : { id, x: x + along, y, width: length, height: thickness });
      along += length;
    }
    if (w >= h) [x, w] = [x + thickness, w - thickness];
    else [y, h] = [y + thickness, h - thickness];
    at = end;
  }
  return tiles;
}

/** L'allongement de la pire case d'une rangée : 1 pour un carré. */
const stretch = (largest: number, smallest: number, area: number, side: number): number =>
  Math.max((side * side * largest) / (area * area), (area * area) / (side * side * smallest));
