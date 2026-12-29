import type { Role } from '../../types/model';

export interface PatientMarkerPosition {
  id: number;
  x: number;
  y: number;
}

export type StaffSymbol = 'doctor' | 'nurse' | 'technician' | 'admin';

/** Places OPD queue markers below the consultation-room bounds in a compact waiting strip. */
export function consultationWaitingPositions(width: number, height: number, count: number, spacing = 22): PatientMarkerPosition[] {
  const total = Math.max(0, Math.floor(count));
  if (!total) return [];
  const gap = Math.max(8, spacing);
  const columns = Math.max(1, Math.floor(Math.max(gap, width - 12) / gap));
  return Array.from({ length: total }, (_, index) => ({
    id: index,
    x: 6 + (index % columns) * gap,
    y: height + gap + Math.floor(index / columns) * gap,
  }));
}

export function staffSymbolForRole(role: Role): StaffSymbol {
  switch (role) {
    case 'doctor': return 'doctor';
    case 'nurse': return 'nurse';
    case 'tech': return 'technician';
    case 'admin': return 'admin';
  }
}

/** Keeps nearby patient anchors visually distinct without changing simulation coordinates. */
export function spreadPatientMarkers<T extends PatientMarkerPosition>(markers: readonly T[], spacing = 22): T[] {
  const result: T[] = [];
  const cellSize = Math.max(1, spacing);
  const grid = new Map<string, number[]>();
  const key = (x: number, y: number) => `${x}:${y}`;
  const candidates: Array<[number, number]> = [[0, 0]];
  const maxRing = Math.max(8, Math.ceil(Math.sqrt(markers.length)) + 1);
  for (let ring = 1; ring <= maxRing; ring++) {
    for (let x = -ring; x <= ring; x++) candidates.push([x, -ring]);
    for (let y = -ring + 1; y <= ring; y++) candidates.push([ring, y]);
    for (let x = ring - 1; x >= -ring; x--) candidates.push([x, ring]);
    for (let y = ring - 1; y > -ring; y--) candidates.push([-ring, y]);
  }
  const spacingSquared = spacing * spacing;
  for (const marker of markers) {
    let position: [number, number] = [marker.x, marker.y];
    for (const [dx, dy] of candidates) {
      const x = marker.x + dx * cellSize;
      const y = marker.y + dy * cellSize;
      const gx = Math.floor(x / cellSize), gy = Math.floor(y / cellSize);
      let overlaps = false;
      for (let ix = gx - 1; ix <= gx + 1 && !overlaps; ix++) for (let iy = gy - 1; iy <= gy + 1 && !overlaps; iy++) {
        for (const index of grid.get(key(ix, iy)) || []) {
          const other = result[index];
          if ((x - other.x) ** 2 + (y - other.y) ** 2 < spacingSquared) { overlaps = true; break; }
        }
      }
      if (!overlaps) { position = [x, y]; break; }
    }
    const placed = { ...marker, x: position[0], y: position[1] };
    const index = result.push(placed) - 1;
    const gx = Math.floor(placed.x / cellSize), gy = Math.floor(placed.y / cellSize);
    const bucket = grid.get(key(gx, gy)) || [];
    bucket.push(index);
    grid.set(key(gx, gy), bucket);
  }
  return result;
}
