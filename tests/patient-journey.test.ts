import { inspectPatientJourney } from '../src/simulation/patientJourney';
import { emptyModel, type Model, type Place } from '../src/types/model';
import type { Patient, SimEvent, SimulationSnapshot } from '../src/simulation/simulationTypes';

function assert(condition: unknown, message: string): asserts condition { if (!condition) throw new Error(message); }
const place=(id:number,type:Place['type'],name:string):Place=>({id,type,name,x:0,y:0,w:10,h:10,groups:[]});
const event=(id:number,time:number,type:SimEvent['type'],placeId:number|null,staffId?:number,detail?:string):SimEvent=>({id,time,type,patientId:2,placeId,staffId,detail});
function patient(status:Patient['status'],placeId:number|null,stage:Patient['stage']='opd'):Patient{return{id:2,generatorId:1,status,stage,treatmentPlan:[],placeId,fromPlaceId:null,targetPlaceId:placeId,x:0,y:0,route:[],routeIndex:0,remainingWalk:0,serviceRemaining:10,admittedUntil:null,needsLab:false,needsPharmacy:false,needsAdmission:false,createdAt:100};}
function snapshot(time:number,events:SimEvent[],current:Patient,queues:Record<number,number[]>):SimulationSnapshot{return{time,running:false,patients:[current],events,queues,stats:{arrived:1,discharged:0,admitted:0,waiting:current.status==='waiting'?1:0,inService:current.status==='being-served'?1:0,blocked:current.status==='blocked'?1:0}};}

export function runPatientJourneyTests():void{
 const model:Model=emptyModel();model.places=[place(1,'gen','Generator'),place(2,'wait','Reception'),place(3,'opd','OPD 1')];model.staff=[{id:9,role:'doctor',name:'Dr Example',assigned:3,count:1,shift:'all',min:1,max:1,efficiency:'normal'}];
 const events=[event(1,100,'arrival',1),event(2,110,'queue-enter',2),event(3,150,'queue-leave',2),event(4,151,'route',3,undefined,'1 connected segment(s)'),event(5,170,'queue-enter',3)];
 const waiting=inspectPatientJourney(model,snapshot(220,events,patient('waiting',3),{3:[2]}),2);
 assert(waiting?.queuePosition===1,'inspection shows the current one-based queue position');
 assert(waiting?.arrivalTime===100&&waiting.waitingSeconds===90,'arrival and cumulative waiting duration use recorded event timestamps, including the current queue period');
 assert(waiting?.assignedOpd==='OPD 1'&&waiting.assignedStaff===null,'inspection identifies the current OPD without inventing a staff assignment before service');
 assert(waiting?.journey.map(item=>item.label).join('|').includes('Entered Reception queue|Left Reception queue|Department transition to OPD 1|Entered OPD 1 queue'),'journey history includes recorded Reception, transition and OPD events in order');
 const serving=inspectPatientJourney(model,snapshot(230,[...events,event(6,225,'queue-leave',3),event(7,225,'service-start',3,9)],patient('being-served',3),{3:[]} ),2);
 assert(serving?.status==='being-served'&&serving.assignedStaff==='Dr Example'&&serving.queuePosition===null,'service state and assigned doctor are derived from the open recorded service event');
 const blocked=inspectPatientJourney(model,snapshot(240,[...events,event(8,235,'blocked',3,undefined,'No connected lab destination')],patient('blocked',3),{}),2);
 assert(blocked?.blockedReason==='No connected lab destination','blocked inspection exposes the recorded reason');
 assert(inspectPatientJourney(model,snapshot(240,[],patient('walking',1,'arrival'),{}),99)===null,'inspection returns no record for a patient absent from the current runtime');
}
