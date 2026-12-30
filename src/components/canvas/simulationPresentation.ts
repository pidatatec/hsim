import type { Role } from '../../types/model';
import { capacityMarkerPositions } from './groupLayout';

export interface PatientMarkerPosition {
  id: number;
  x: number;
  y: number;
}

export type StaffSymbol = 'doctor' | 'nurse' | 'technician' | 'admin';

/** Places OPD queue markers inside the configured consultation-room bounds. */
export function consultationWaitingPositions(width: number, height: number, count: number, spacing = 22): PatientMarkerPosition[] {
  const total = Math.max(0, Math.floor(count));
  if (!total) return [];
  const positions = capacityMarkerPositions(total, width, height, 6);
  return positions.map((position, id) => ({ ...position, id }));
}

/** Retains each queued patient's seat while assigning newcomers to the lowest free seat. */
export function assignStableQueueSeats(patientIds: readonly number[], previous: ReadonlyMap<number, number>, seatCount: number): Map<number, number> {
  const present = new Set(patientIds), assigned = new Map<number, number>(), occupied = new Set<number>(), capacity = Math.max(0, Math.floor(seatCount));
  for (const id of patientIds) {
    const seat = previous.get(id);
    if (seat !== undefined && seat >= 0 && seat < capacity && !occupied.has(seat)) { assigned.set(id, seat); occupied.add(seat); }
  }
  let nextSeat = occupied.size ? Math.max(...occupied) + 1 : 0;
  for (const id of patientIds) {
    if (assigned.has(id)) continue;
    let seat = nextSeat;
    while (occupied.has(seat) && seat < capacity) seat++;
    if (seat >= capacity) { seat = 0; while (occupied.has(seat) && seat < capacity) seat++; }
    assigned.set(id, seat);
    occupied.add(seat);
    nextSeat = seat + 1;
  }
  return new Map([...assigned].filter(([id]) => present.has(id)));
}

/** Keeps established waiters in their seats while allowing new arrivals to finish their approach. */
export function shouldUseQueueSeat(from: {x:number;y:number}|undefined, to: {x:number;y:number}|undefined, progress: number): boolean {
  return !from || !to || from.x === to.x && from.y === to.y || progress >= 1;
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
