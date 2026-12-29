export const MIN_SIMULATION_SPEED = 1;
export const MAX_SIMULATION_SPEED = 900;

export function parseSimulationSpeed(value: string | number): number | null {
  if (typeof value === 'string' && value.trim() === '') return null;
  const speed = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(speed) && Number.isSafeInteger(speed) && speed >= MIN_SIMULATION_SPEED && speed <= MAX_SIMULATION_SPEED ? speed : null;
}
