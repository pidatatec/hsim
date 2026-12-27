import { runSimulationTests } from '../.test-build/simulation.test.mjs';
runSimulationTests();
console.log('Simulation tests passed: routing, FIFO queues, shift boundaries, ward staffing/capacity, and deterministic seed.');
