import { emptyModel, type Place } from '../src/types/model';
import { calculateSimulationMetrics } from '../src/simulation/simulationMetrics';
import { createSimulationEngine } from '../src/simulation/simulationEngine';
import { simulationAnalyticsCsv } from '../src/simulation/csvExport';
import type { Patient, SimEvent, SimulationSnapshot } from '../src/simulation/simulationTypes';

function assert(condition:unknown,message:string):asserts condition{if(!condition)throw new Error(message)}
const place=(id:number,type:Place['type'],name:string):Place=>({id,type,name,x:0,y:0,w:10,h:10,groups:[],cap:2,pharmacists:2});
const event=(id:number,time:number,patientId:number,type:SimEvent['type'],placeId:number):SimEvent=>({id,time,patientId,type,placeId});
function patient(id:number,status:Patient['status'],placeId:number):Patient{return{id,generatorId:1,status,stage:'lab',placeId,fromPlaceId:null,targetPlaceId:null,x:0,y:0,route:[],routeIndex:0,remainingWalk:0,serviceRemaining:0,admittedUntil:null,needsLab:false,needsPharmacy:false,needsAdmission:false,createdAt:0}}
function snap(events:SimEvent[],patients:Patient[],queues:Record<number,number[]>):SimulationSnapshot{return{time:100,running:false,events,patients,queues,stats:{arrived:2,discharged:0,admitted:0,waiting:Object.values(queues).reduce((n,q)=>n+q.length,0),inService:patients.filter(p=>p.status==='being-served').length,blocked:0}}}

export function runDepartmentMonitoringTests():void{
 const model=emptyModel();model.places=[place(1,'wait','Reception'),place(2,'lab','Lab'),place(3,'pharm','Pharmacy'),place(4,'opd','OPD'),{...place(5,'ward','Ward'),groups:[{name:'beds',rows:1,cols:2,pitch:1}],ratio:2}];
 const events=[event(1,1,11,'queue-enter',2),event(2,2,11,'queue-leave',2),event(3,2,11,'service-start',2),event(4,3,11,'service-finish',2),event(5,4,12,'queue-enter',1),event(6,4,12,'queue-leave',1),event(7,5,12,'queue-enter',3),event(8,6,12,'queue-leave',3),event(9,6,12,'service-start',3),event(10,7,12,'service-finish',3),event(11,8,11,'queue-enter',2),event(12,9,11,'queue-leave',2),event(13,9,11,'service-start',2),event(14,10,11,'service-finish',2)];
 const metrics=calculateSimulationMetrics(model,snap(events,[patient(11,'discharged',2),patient(12,'discharged',3)],{2:[],3:[]}));
 const lab=metrics.departments.find(item=>item.placeId===2)!,pharmacy=metrics.departments.find(item=>item.placeId===3)!,reception=metrics.departments.find(item=>item.placeId===1)!;
 assert(lab.totalVisited===1&&lab.completed===1,'Lab visit total counts unique patients across repeat visits and persists after service completion');
 assert(lab.averageWaitingSeconds===1&&lab.waitingPeriods===2&&lab.averageServiceSeconds===1&&lab.servicePeriods===2,'Lab averages use both completed queue and service timestamp pairs without double-counting a repeat visit');
 assert(pharmacy.totalVisited===1&&pharmacy.completed===1,'Pharmacy visit total increments from queue entry and persists after completion');
 assert(pharmacy.averageWaitingSeconds===1&&pharmacy.waitingPeriods===1&&pharmacy.averageServiceSeconds===1&&pharmacy.servicePeriods===1,'Pharmacy wait and service averages use completed timestamp pairs');
 const csv=simulationAnalyticsCsv(metrics),labScope='lab:Lab (#2)';
 assert(csv.includes(`"department_waiting_average","${labScope}","${lab.averageWaitingSeconds}","seconds"`)&&csv.includes(`"department_waiting_completed_periods","${labScope}","${lab.waitingPeriods}","periods"`)&&csv.includes(`"department_service_average","${labScope}","${lab.averageServiceSeconds}","seconds"`)&&csv.includes(`"department_service_completed_periods","${labScope}","${lab.servicePeriods}","periods"`),'analytics CSV exports the same department averages and completed sample counts shown in Live monitoring');
 assert(lab.queueLength===0&&lab.inService===0&&pharmacy.queueLength===0&&pharmacy.inService===0,'queue and in-service counts return to zero after service completion');
 assert(reception.totalVisited===1&&reception.completed===1,'Reception visits and queue completions are counted');
 assert(metrics.departments.find(item=>item.placeId===4)?.totalVisited===0,'OPDs are included in department monitoring');
 assert(reception.waitingPeriods===1&&reception.averageWaitingSeconds===0&&reception.servicePeriods===0,'Reception queue wait uses queue-leave time and reports no service sample');
 const activeEvents=[event(1,1,11,'queue-enter',2),event(2,2,12,'queue-enter',3),event(3,3,12,'queue-leave',3),event(4,3,12,'service-start',3)];
 const active=calculateSimulationMetrics(model,snap(activeEvents,[patient(11,'waiting',2),patient(12,'being-served',3)],{2:[11],3:[]}));
 assert(active.departments.find(item=>item.placeId===2)?.totalVisited===1&&active.departments.find(item=>item.placeId===2)?.queueLength===1,'Lab monitoring matches the recorded entry event and current queue');
 assert(active.departments.find(item=>item.placeId===3)?.totalVisited===1&&active.departments.find(item=>item.placeId===3)?.inService===1,'Pharmacy monitoring matches recorded entry and service events');
 assert(active.departments.find(item=>item.placeId===2)?.waitingPeriods===0&&active.departments.find(item=>item.placeId===2)?.averageWaitingSeconds===0,'an unfinished Lab wait does not enter the completed-period average');
 assert(active.departments.find(item=>item.placeId===3)?.servicePeriods===0&&active.departments.find(item=>item.placeId===3)?.averageServiceSeconds===0,'an unfinished Pharmacy service does not enter the completed-period average');
 const otherEvents=[event(1,1,21,'queue-enter',4),event(2,5,21,'queue-leave',4),event(3,5,21,'service-start',4),event(4,15,21,'service-finish',4),event(5,20,22,'queue-enter',5),event(6,25,22,'queue-leave',5),event(7,25,22,'admission',5)];
 const other=calculateSimulationMetrics(model,snap(otherEvents,[patient(21,'discharged',4),{...patient(22,'admitted',5),stage:'ward'}],{4:[],5:[]}));
 const opd=other.departments.find(item=>item.placeId===4)!,ward=other.departments.find(item=>item.placeId===5)!;
 assert(opd.averageWaitingSeconds===4&&opd.waitingPeriods===1&&opd.averageServiceSeconds===10&&opd.servicePeriods===1,'OPD averages use completed queue and service periods');
 assert(ward.averageWaitingSeconds===5&&ward.waitingPeriods===1&&ward.completed===1&&ward.servicePeriods===0,'Ward wait ends at queue leave and admission is counted as completion without inventing a service duration');
 const engine=createSimulationEngine(model);engine.step(1);engine.reset();const reset=calculateSimulationMetrics(model,engine.snapshot());
 assert(reset.departments.every(item=>item.totalVisited===0&&item.completed===0),'simulation reset clears cumulative department counts with the event history');
}
