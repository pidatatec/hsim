import { MAX_SIMULATION_SPEED, MIN_SIMULATION_SPEED, parseSimulationSpeed } from '../src/simulation/simulationControls';

function assert(condition: unknown, message: string): asserts condition { if (!condition) throw new Error(message); }

export function runSimulationControlTests(): void {
  assert(MIN_SIMULATION_SPEED === 1 && MAX_SIMULATION_SPEED === 900, 'editable speed keeps the existing slider range');
  for (const value of ['', ' ', '0', '-1', '901', '1.5', 'NaN', 'Infinity', 'not a number']) assert(parseSimulationSpeed(value) === null, `invalid speed ${JSON.stringify(value)} is rejected`);
  for (const value of [1, 2, 60, 450, 900]) assert(parseSimulationSpeed(String(value)) === value, 'numeric entry and slider values share the same validated speed parser');
  assert(parseSimulationSpeed(Number.POSITIVE_INFINITY) === null && parseSimulationSpeed(Number.NaN) === null, 'non-finite numeric speed values are rejected');
}
