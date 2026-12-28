import { runSimulationTests } from './simulation.test';
import { runStaffEmptyStateTests } from './staff-empty-state.test';
import { runStaffAssignmentTests } from './staff-assignment.test';
runSimulationTests();runStaffEmptyStateTests();runStaffAssignmentTests();
console.log('Tests passed: simulation behavior, all five Staff filters, place-ID assignments, editing, and JSON persistence.');
