import { createSimulationEngine } from '../src/simulation/simulationEngine';
import { emptyModel, type Model, type Place, type Staff, type TreatmentDepartment } from '../src/types/model';
import type { PatientStage } from '../src/simulation/simulationTypes';

function assert(condition:unknown,message:string):asserts condition {if(!condition)throw new Error(message);}
function place(id:number,type:Place['type'],x:number,props:Record<string,unknown>={}):Place{return{id,type,name:`${type}-${id}`,x,y:0,w:2,h:2,groups:[],...props};}
function staff(id:number,role:Staff['role'],assigned:number,min:number,max=min):Staff{return{id,role,name:`${role}-${id}`,assigned,count:1,shift:'all',min,max,efficiency:'normal'};}

function runJourney(plan:TreatmentDepartment[],order?:TreatmentDepartment[]):{plan:PatientStage[];visited:number[];patientStatus:string;events:ReturnType<ReturnType<typeof createSimulationEngine>['snapshot']>['events']} {
 const model:Model=emptyModel();model.settings={startHour:7,pLab:plan.includes('lab')?1:0,pPharm:plan.includes('pharm')?1:0,pAdmit:plan.includes('ward')?1:0,walk:100,seed:91,...(order?{treatmentOrder:order}:{})};model.places=[place(1,'gen',0,{min:1,max:1,from:0,to:24}),place(2,'opd',2,{cap:1}),place(3,'lab',4,{cap:1,avg:1}),place(4,'pharm',6,{pharmacists:1}),place(5,'ward',8,{ratio:1,minStay:0,maxStay:0,groups:[{name:'Bed',rows:1,cols:1,pitch:1}]}),place(6,'sink',10)];model.links=[{a:1,b:2},{a:2,b:3},{a:3,b:4},{a:4,b:5},{a:5,b:6}];model.staff=[staff(11,'doctor',2,.1),staff(12,'tech',3,1),staff(13,'admin',4,1),staff(14,'nurse',5,1)];const engine=createSimulationEngine(model);let snapshot=engine.step(1);for(let tick=0;tick<1200&&!snapshot.events.some(event=>event.type==='discharge'&&event.patientId===1);tick++)snapshot=engine.step(1);const patient=snapshot.patients.find(item=>item.id===1)!;const visited=snapshot.events.filter(event=>event.patientId===1&&(event.type==='service-start'||event.type==='admission')).map(event=>event.placeId!).filter(id=>id!==1);return{plan:patient.treatmentPlan??[],visited,patientStatus:patient.status,events:snapshot.events.filter(event=>event.patientId===1)};
}

export function runPatientTreatmentPlanTests():void {
 const cases:Array<{name:string;plan:TreatmentDepartment[];order?:TreatmentDepartment[];visited:number[]}>= [
  {name:'OPD → Lab → Exit',plan:['lab'],visited:[2,3]},
  {name:'OPD → Pharmacy → Exit',plan:['pharm'],visited:[2,4]},
  {name:'OPD → Lab → Pharmacy → Exit',plan:['lab','pharm'],visited:[2,3,4]},
  {name:'OPD → Ward → Exit',plan:['ward'],visited:[2,5]},
  {name:'OPD → Exit',plan:[],visited:[2]},
  {name:'OPD → Lab → Ward → Exit',plan:['lab','ward'],order:['lab','ward','pharm'],visited:[2,3,5]},
 ];
 for(const test of cases){const run=runJourney(test.plan,test.order);assert(run.plan.join(',')===test.plan.join(','),`${test.name}: patient stores its configured ordered treatment plan`);assert(run.visited.join(',')===test.visited.join(','),`${test.name}: patient visits only the requested departments, in order`);assert(run.patientStatus==='discharged'&&run.events.at(-1)?.type==='discharge'&&run.events.at(-1)?.placeId===6,`${test.name}: patient reaches Exit before discharge`)}
 const blockedModel:Model=emptyModel();blockedModel.settings={startHour:7,pLab:1,pPharm:0,pAdmit:0,walk:100,seed:2};blockedModel.places=[place(1,'gen',0,{min:1,max:1,from:0,to:24}),place(2,'opd',2,{cap:1}),place(3,'lab',4,{cap:1}),place(4,'sink',6)];blockedModel.links=[{a:1,b:2},{a:2,b:4}];blockedModel.staff=[staff(21,'doctor',2,.1)];const blockedEngine=createSimulationEngine(blockedModel);let blocked=blockedEngine.step(1);for(let tick=0;tick<30&&!blocked.events.some(event=>event.type==='blocked'&&event.patientId===1);tick++)blocked=blockedEngine.step(1);assert(blocked.patients.find(patient=>patient.id===1)?.status==='blocked'&&blocked.events.some(event=>event.type==='blocked'&&event.patientId===1&&event.detail?.includes('lab')),'an unreachable required department leaves the patient visible as blocked and records the reason instead of skipping it');
}
