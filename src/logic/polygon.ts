/** Pure geometry helpers. Every shape in Polygonia is built from these. */

export interface Point {
  x: number;
  y: number;
}

/**
 * Points of a regular polygon centred on (cx, cy).
 * `rotation` is in radians; 0 puts the first corner straight up.
 */
export function regularPolygon(
  sides: number,
  radius: number,
  cx = 0,
  cy = 0,
  rotation = 0,
): Point[] {
  if (!Number.isInteger(sides) || sides < 3) {
    throw new RangeError(`A polygon needs at least 3 sides, got ${sides}`);
  }
  const points: Point[] = [];
  for (let i = 0; i < sides; i++) {
    const a = rotation - Math.PI / 2 + (i * 2 * Math.PI) / sides;
    points.push({ x: cx + radius * Math.cos(a), y: cy + radius * Math.sin(a) });
  }
  return points;
}

/** Points of a spiky star (hedgehogs, Spikey). Alternates outer and inner radius. */
export function starPolygon(
  spikes: number,
  outer: number,
  inner: number,
  cx = 0,
  cy = 0,
  rotation = 0,
): Point[] {
  if (!Number.isInteger(spikes) || spikes < 3) {
    throw new RangeError(`A star needs at least 3 spikes, got ${spikes}`);
  }
  const points: Point[] = [];
  for (let i = 0; i < spikes * 2; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = rotation - Math.PI / 2 + (i * Math.PI) / spikes;
    points.push({ x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) });
  }
  return points;
}
