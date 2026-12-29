import { consultationWaitingPositions, spreadPatientMarkers, staffSymbolForRole } from '../src/components/canvas/simulationPresentation';
import type { Role } from '../src/types/model';

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

export function runSimulationPresentationTests(): void {
  const source = [{ id: 1, x: 20, y: 20 }, { id: 2, x: 20, y: 20 }, { id: 3, x: 24, y: 22 }, { id: 4, x: 80, y: 80 }];
  const positions = spreadPatientMarkers(source, 18);
  assert(positions.length === source.length && positions.every((position, index) => position.id === source[index].id), 'marker layout preserves every patient and their stable ID order');
  for (let left = 0; left < positions.length; left++) for (let right = left + 1; right < positions.length; right++) {
    const distance = Math.hypot(positions[left].x - positions[right].x, positions[left].y - positions[right].y);
    assert(distance >= 18, 'co-located and nearby patient symbols receive non-overlapping positions');
  }
  assert(source.every((position, index) => position.x === [20, 20, 24, 80][index]), 'visual layout does not mutate simulation patient coordinates');
  const opdQueue = consultationWaitingPositions(120, 80, 5, 20);
  assert(opdQueue.length === 5 && opdQueue.every(position => position.y > 80), 'OPD queue markers are laid out below and outside the consultation-room bounds');
  assert(new Set(opdQueue.map(position => `${position.x},${position.y}`)).size === opdQueue.length, 'multiple queued patients receive distinct waiting positions outside the consultation room');
  const roles: Role[] = ['doctor', 'nurse', 'tech', 'admin'];
  const symbols = roles.map(staffSymbolForRole);
  assert(new Set(symbols).size === roles.length, 'doctor, nurse, technician and admin have distinct staff symbols');
  assert(symbols.join(',') === 'doctor,nurse,technician,admin', 'staff symbol mapping remains stable for all supported roles');
}
