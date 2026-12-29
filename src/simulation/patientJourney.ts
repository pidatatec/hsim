import type { Model } from '../types/model';
import type { PatientStatus, SimEvent, SimulationSnapshot } from './simulationTypes';

export interface PatientJourneyEntry {
  id: number;
  time: number;
  label: string;
  location: string | null;
  staff: string | null;
  detail: string | null;
}

export interface PatientInspection {
  patientId: number;
  status: PatientStatus;
  location: string | null;
  queuePosition: number | null;
  assignedOpd: string | null;
  assignedStaff: string | null;
  arrivalTime: number | null;
  waitingSeconds: number | null;
  blockedReason: string | null;
  journey: PatientJourneyEntry[];
}

function eventLabel(event: SimEvent, location: string | null): string {
  switch (event.type) {
    case 'arrival': return 'Arrival';
    case 'queue-enter': return `Entered ${location ?? 'department'} queue`;
    case 'queue-leave': return `Left ${location ?? 'department'} queue`;
    case 'service-start': return `Service started at ${location ?? 'department'}`;
    case 'service-finish': return `Service completed at ${location ?? 'department'}`;
    case 'route': return `Department transition to ${location ?? 'unknown destination'}`;
    case 'admission': return `Admitted to ${location ?? 'ward'}`;
    case 'bed-release': return `Bed released at ${location ?? 'ward'}`;
    case 'discharge': return 'Discharged';
    case 'blocked': return `Blocked at ${location ?? 'department'}`;
    default: return event.type;
  }
}

function waitingDuration(events: SimEvent[], now: number, isWaiting: boolean): number | null {
  let total = 0;
  let hasQueueHistory = false;
  const entered: number[] = [];
  for (const event of events) {
    if (event.type === 'queue-enter') {
      entered.push(event.time);
      hasQueueHistory = true;
    } else if (event.type === 'queue-leave' || event.type === 'service-start' || event.type === 'admission') {
      const start = entered.shift();
      if (start !== undefined) total += Math.max(0, event.time - start);
    }
  }
  if (!hasQueueHistory) return null;
  if (isWaiting && entered.length) total += Math.max(0, now - entered.at(-1)!);
  return total;
}

export function inspectPatientJourney(model: Model, snapshot: SimulationSnapshot, patientId: number): PatientInspection | null {
  const patient = snapshot.patients.find(item => item.id === patientId);
  if (!patient) return null;
  const events = snapshot.events.filter(event => event.patientId === patientId);
  const journey = events.map(event => {
    const place = event.placeId === null ? undefined : model.places.find(item => item.id === event.placeId);
    const staff = event.staffId === undefined ? undefined : model.staff.find(item => item.id === event.staffId);
    return { id: event.id, time: event.time, label: eventLabel(event, place?.name ?? null), location: place?.name ?? null, staff: staff?.name ?? null, detail: event.detail ?? null };
  });
  const place = patient.placeId === null ? undefined : model.places.find(item => item.id === patient.placeId);
  const target = patient.targetPlaceId === null ? undefined : model.places.find(item => item.id === patient.targetPlaceId);
  const currentQueue = patient.status === 'waiting' && patient.placeId !== null ? snapshot.queues[patient.placeId] ?? [] : [];
  const queueIndex = currentQueue.indexOf(patient.id);
  const currentService = patient.status === 'being-served' ? [...events].reverse().find(event => event.type === 'service-start') : undefined;
  const arrival = events.find(event => event.type === 'arrival');
  const location = patient.status === 'walking' && target ? `Walking to ${target.name}` : place?.name ?? null;
  const assignedOpdPlace = patient.stage === 'opd' && target?.type === 'opd' ? target : patient.stage === 'opd' && place?.type === 'opd' ? place : undefined;
  const assignedStaff = currentService?.staffId === undefined ? null : model.staff.find(staff => staff.id === currentService.staffId)?.name ?? null;
  const blocked = patient.status === 'blocked' ? [...events].reverse().find(event => event.type === 'blocked') : undefined;
  return {
    patientId,
    status: patient.status,
    location,
    queuePosition: queueIndex < 0 ? null : queueIndex + 1,
    assignedOpd: assignedOpdPlace?.name ?? null,
    assignedStaff,
    arrivalTime: arrival?.time ?? null,
    waitingSeconds: waitingDuration(events, snapshot.time, patient.status === 'waiting'),
    blockedReason: blocked?.detail ?? null,
    journey,
  };
}
