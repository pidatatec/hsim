import type { Model, PlaceType } from '../types/model';

export type PatientStatus = 'walking' | 'waiting' | 'being-served' | 'admitted' | 'discharged' | 'blocked';
export type PatientStage = 'arrival' | 'opd' | 'lab' | 'pharm' | 'ward' | 'sink';
export interface Patient { id:number; generatorId:number; status:PatientStatus; stage:PatientStage; treatmentPlan?:PatientStage[]; placeId:number|null; fromPlaceId:number|null; targetPlaceId:number|null; x:number; y:number; route:number[]; routeIndex:number; remainingWalk:number; serviceRemaining:number; admittedUntil:number|null; needsLab:boolean; needsPharmacy:boolean; needsAdmission:boolean; createdAt:number; }
export interface SimEvent { id:number; time:number; patientId:number|null; type:'arrival'|'arrival-backpressure'|'queue-enter'|'service-start'|'service-finish'|'admission'|'bed-release'|'discharge'|'blocked'|'route'|'queue-leave'; placeId:number|null; staffId?:number; detail?:string; }
export interface SimulationSnapshot { time:number; running:boolean; patients:Patient[]; events:SimEvent[]; queues:Record<number,number[]>; stats:{arrived:number;discharged:number;admitted:number;waiting:number;inService:number;blocked:number}; }
export interface QueueManager { queues:Map<number,number[]>; }
export interface EngineState extends SimulationSnapshot { rng:number; nextPatientId:number; nextEventId:number; nextArrival:Record<string,number>; serviceByPatient:Record<number,number>; modelSignature:string; totalArrivals:number; totalDischarges:number; }
export interface Engine { start():void; pause():void; reset(model?:Model):void; step(seconds?:number):SimulationSnapshot; snapshot():SimulationSnapshot; }
export const placeServiceRole:Partial<Record<PlaceType,'doctor'|'nurse'|'tech'|'admin'>>={opd:'doctor',lab:'tech',pharm:'admin'};
