import { emptyModel, type Model, type Place, type Staff } from '../src/types/model';
import { shortestRoute } from '../src/simulation/patientFlow';
import { createQueueManager, dequeue, enqueue, queueLength } from '../src/simulation/queueManager';
import { isStaffOnShift, staffServiceSeconds } from '../src/simulation/staffScheduler';
import { createSimulationEngine } from '../src/simulation/simulationEngine';

function assert(condition:unknown,message:string):asserts condition {if(!condition)throw new Error(message);}
function place(id:number,type:Place['type'],x:number,props:Record<string,unknown>={}):Place{return{id,type,name:`${type}-${id}`,x,y:0,w:2,h:2,groups:[],...props};}
function baseModel():Model {const model=emptyModel();model.settings={startHour:7,pLab:0,pPharm:0,pAdmit:1,walk:100,seed:19};model.places=[place(1,'gen',0,{min:1,max:1,from:0,to:24}),place(2,'ward',1,{ratio:1,minStay:1,maxStay:1,groups:[{name:'Bed',rows:1,cols:1,pitch:1}]}),place(3,'sink',2)];model.links=[{a:1,b:2},{a:2,b:3}];return model;}
export function runSimulationTests():void {
 const m=baseModel();assert(shortestRoute(m,1,3)?.join(',')==='1,2,3','routing should find the connected path');assert(shortestRoute(m,1,99)===null,'routing should reject disconnected targets');
 const q=createQueueManager();enqueue(q,4,11);enqueue(q,4,12);assert(dequeue(q,4)===11,'queue should be FIFO');assert(dequeue(q,4,99)===null,'missing patient cannot corrupt queue');assert(queueLength(q,4)===1,'queue length should remain nonnegative');assert(dequeue(q,4)===12&&queueLength(q,4)===0,'queue drains to zero');
 const worker={shift:'night'} as Staff;assert(isStaffOnShift(worker,22*3600),'night shift starts at 22:00');assert(isStaffOnShift(worker,5*3600),'night shift continues across midnight');assert(!isStaffOnShift(worker,6*3600),'night shift ends at 06:00');assert(!isStaffOnShift({shift:'morning'} as Staff,14*3600),'morning shift ends at 14:00');
 assert(staffServiceSeconds({role:'doctor',min:2,max:2} as Staff,()=>0)===120,'doctor service values convert minutes to seconds');assert(staffServiceSeconds({role:'tech',min:2,max:2} as Staff,()=>0)===2,'technician service values remain seconds');
 const unstaffed=baseModel(),nurse:Staff={id:1,role:'nurse',name:'Night nurse',assigned:2,count:1,shift:'night',min:1,max:2,efficiency:'normal'};unstaffed.staff=[nurse];const engine=createSimulationEngine(unstaffed);const waiting=engine.step(12);assert(waiting.stats.arrived>0,'generator should create patients');assert(waiting.stats.admitted===0,'ward must not admit without an on-shift nurse');assert((waiting.queues[2]?.length||0)>0,'patients should remain in ward queue while staffing is unavailable');
 const staffed=baseModel();staffed.staff=[{...nurse,shift:'all'}];const admitted=createSimulationEngine(staffed).step(12);assert(admitted.stats.admitted===1,'ward admits up to staffed bed capacity');assert((admitted.queues[2]?.length||0)>0,'excess patients remain queued instead of being discarded');
 const a=createSimulationEngine(baseModel()).step(20),b=createSimulationEngine(baseModel()).step(20);assert(JSON.stringify(a.patients)===JSON.stringify(b.patients),'configured seed should produce deterministic patients');assert(JSON.stringify(a.events)===JSON.stringify(b.events),'configured seed should produce deterministic events');
}
