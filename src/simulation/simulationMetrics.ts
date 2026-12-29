import type { Model, PlaceType, Role } from '../types/model';
import { activeStaff, staffUnits } from './staffScheduler';
import { placeServiceRole, type SimulationSnapshot } from './simulationTypes';

const DAY_SECONDS=86400;
const serviceRoles:Role[]=['doctor','tech','admin'];
export interface WaitingMetrics { averageSeconds:number; maximumSeconds:number; percentile90Seconds:number; periods:number; completedPeriods:number; ongoingPeriods:number; }
export interface StaffUtilizationMetric { staffId:number; name:string; role:Role; placeId:number; placeName:string; serviceSeconds:number; availableSeconds:number; staffUnits:number; utilizationPercent:number|null; }
export interface WardStaffingMetric { placeId:number; name:string; totalBeds:number; occupiedBeds:number; availableBeds:number; nursesOnShift:number; staffedBedCapacity:number; }
export interface OccupancyPoint { time:number; occupiedBeds:number; occupancyPercent:number; }
export interface BedOccupancyMetrics { totalBeds:number; occupiedBeds:number; availableBeds:number; occupancyPercent:number; timeWeightedOccupancyPercent:number; history:OccupancyPoint[]; }
export interface PatientFlowPoint { time:number; inHospital:number; waiting:number; }
export interface SimulationCounts { arrivals:number; inHospital:number; walking:number; waiting:number; inService:number; admitted:number; blocked:number; discharged:number; }
export interface LengthOfStayMetrics { averageSeconds:number|null; completedPatients:number; }
export interface DepartmentMetrics { placeId:number; name:string; type:PlaceType; queueLength:number; inService:number; capacity:number|null; occupancy:number; availableCapacity:number|null; utilizationPercent:number|null; averageWaitingSeconds:number; waitingPeriods:number; staffRole:Role|null; assignedStaffUnits:number; onShiftStaffUnits:number; busyStaffUnits:number; availableStaffUnits:number; admittedPatients:number; totalBeds:number; occupiedBeds:number; availableBeds:number; staffedAdmissionCapacity:number; }
export interface SimulationMetrics { time:number; counts:SimulationCounts; waiting:WaitingMetrics; lengthOfStay:LengthOfStayMetrics; patientFlow:PatientFlowPoint[]; departments:DepartmentMetrics[]; staffUtilization:StaffUtilizationMetric[]; wards:WardStaffingMetric[]; beds:BedOccupancyMetrics; }

function count(value:unknown):number{return Math.max(0,Math.floor(Number(value)||0));}
function waitKey(patientId:number,placeId:number):string{return`${patientId}:${placeId}`;}
function onShiftSeconds(start:number,end:number,shift:string):number {
 if(end<=start)return 0;
 const normalized=(shift||'all').toLowerCase();if(normalized==='all')return end-start;
 const windows:Record<string,[number,number]>={morning:[6*3600,14*3600],day:[8*3600,16*3600],evening:[14*3600,22*3600],night:[22*3600,30*3600]};const window=windows[normalized];if(!window)return 0;
 let seconds=0;const first=Math.floor(start/DAY_SECONDS)-1,last=Math.floor(end/DAY_SECONDS);
 for(let day=first;day<=last;day++){const left=day*DAY_SECONDS+window[0],right=day*DAY_SECONDS+window[1];seconds+=Math.max(0,Math.min(end,right)-Math.max(start,left));}
 return seconds;
}
function bedCount(place:Model['places'][number]):number{return(place.groups||[]).reduce((total,group)=>total+count(group.rows)*count(group.cols),0);}
function percentile90(values:number[]):number {if(!values.length)return 0;const sorted=[...values].sort((a,b)=>a-b);return sorted[Math.max(0,Math.ceil(sorted.length*.9)-1)];}

export function calculateSimulationMetrics(model:Model,snapshot:SimulationSnapshot):SimulationMetrics {
 const startTime=(Number(model.settings.startHour)||0)*3600,endTime=Math.max(startTime,snapshot.time),events=snapshot.events;
 const counts:SimulationCounts={arrivals:snapshot.stats.arrived,inHospital:snapshot.patients.filter(patient=>patient.status!=='discharged').length,walking:snapshot.patients.filter(patient=>patient.status==='walking').length,waiting:snapshot.stats.waiting,inService:snapshot.stats.inService,admitted:snapshot.stats.admitted,blocked:snapshot.stats.blocked,discharged:snapshot.stats.discharged};
 const pendingWaits=new Map<string,number[]>(),waitDurations:number[]=[];
 for(const event of events){if(event.patientId===null||event.placeId===null)continue;const key=waitKey(event.patientId,event.placeId);
  if(event.type==='queue-enter'){const entries=pendingWaits.get(key)||[];entries.push(event.time);pendingWaits.set(key,entries)}
  else if(event.type==='service-start'||event.type==='admission'){const entries=pendingWaits.get(key),entered=entries?.shift();if(entered!==undefined)waitDurations.push(Math.max(0,event.time-entered));if(entries&&!entries.length)pendingWaits.delete(key)}
 }
 let ongoingPeriods=0;for(const entries of pendingWaits.values())for(const entered of entries){waitDurations.push(Math.max(0,endTime-entered));ongoingPeriods++}
 const completedPeriods=waitDurations.length-ongoingPeriods,waiting:WaitingMetrics={averageSeconds:waitDurations.length?waitDurations.reduce((sum,value)=>sum+value,0)/waitDurations.length:0,maximumSeconds:waitDurations.reduce((maximum,value)=>Math.max(maximum,value),0),percentile90Seconds:percentile90(waitDurations),periods:waitDurations.length,completedPeriods,ongoingPeriods};

 const arrivals=new Map<number,number>(),completedStays:number[]=[];
 for(const event of events){if(event.patientId===null)continue;if(event.type==='arrival')arrivals.set(event.patientId,event.time);else if(event.type==='discharge'){const arrival=arrivals.get(event.patientId);if(arrival!==undefined)completedStays.push(Math.max(0,event.time-arrival));arrivals.delete(event.patientId)}}
 const lengthOfStay:LengthOfStayMetrics={averageSeconds:completedStays.length?completedStays.reduce((sum,value)=>sum+value,0)/completedStays.length:null,completedPatients:completedStays.length};

 const patientFlow:PatientFlowPoint[]=[{time:startTime,inHospital:0,waiting:0}];let inHospital=0,waitingNow=0;
 for(const event of events){if(event.type==='arrival')inHospital++;else if(event.type==='discharge')inHospital=Math.max(0,inHospital-1);else if(event.type==='queue-enter')waitingNow++;else if(event.type==='queue-leave')waitingNow=Math.max(0,waitingNow-1);else continue;const point={time:event.time,inHospital,waiting:waitingNow},last=patientFlow[patientFlow.length-1];if(last.time===point.time)patientFlow[patientFlow.length-1]=point;else patientFlow.push(point)}
 if(patientFlow[patientFlow.length-1].time<endTime)patientFlow.push({time:endTime,inHospital,waiting:waitingNow});

 const currentServices=new Map<number,{placeId:number;staffId:number|undefined}>();
 for(const event of events){if(event.patientId===null)continue;if(event.type==='service-start')currentServices.set(event.patientId,{placeId:event.placeId??-1,staffId:event.staffId});else if(event.type==='service-finish')currentServices.delete(event.patientId)}
 const departmentWaits=new Map<number,number[]>(),pendingDepartmentWaits=new Map<string,number[]>();
 for(const event of events){if(event.patientId===null||event.placeId===null)continue;const key=waitKey(event.patientId,event.placeId);if(event.type==='queue-enter'){const entries=pendingDepartmentWaits.get(key)||[];entries.push(event.time);pendingDepartmentWaits.set(key,entries)}else if(event.type==='queue-leave'||event.type==='service-start'||event.type==='admission'){const entries=pendingDepartmentWaits.get(key),entered=entries?.shift();if(entered!==undefined){const values=departmentWaits.get(event.placeId)||[];values.push(Math.max(0,event.time-entered));departmentWaits.set(event.placeId,values)}if(entries&&!entries.length)pendingDepartmentWaits.delete(key)}}
 for(const [key,entries] of pendingDepartmentWaits){const placeId=Number(key.slice(key.indexOf(':')+1)),values=departmentWaits.get(placeId)||[];for(const entered of entries)values.push(Math.max(0,endTime-entered));departmentWaits.set(placeId,values)}
 const departmentTypes:PlaceType[]=['opd','lab','pharm','ward','wait'];
 const departments:DepartmentMetrics[]=model.places.filter(place=>departmentTypes.includes(place.type)).map(place=>{const staffRole:Role|null=placeServiceRole[place.type]??(place.type==='ward'?'nurse':null),pool=staffRole?model.staff.filter(person=>person.role===staffRole&&person.assigned!=null&&Number(person.assigned)===place.id):[],assignedStaffUnits=pool.reduce((sum,person)=>sum+count(person.count),0),onShiftStaffUnits=staffUnits(staffRole?activeStaff(model,place,endTime,staffRole):[]),busyStaffUnits=pool.reduce((sum,person)=>sum+[...currentServices.values()].filter(service=>service.placeId===place.id&&service.staffId===person.id).length,0),availableStaffUnits=Math.max(0,onShiftStaffUnits-busyStaffUnits),queueLength=snapshot.queues[place.id]?.length||0,inService=snapshot.patients.filter(patient=>patient.status==='being-served'&&patient.placeId===place.id).length,admittedPatients=place.type==='ward'?snapshot.patients.filter(patient=>patient.status==='admitted'&&patient.placeId===place.id).length:0,totalBeds=place.type==='ward'?bedCount(place):0,occupiedBeds=admittedPatients,configuredCapacity=place.type==='ward'?totalBeds:place.type==='wait'?bedCount(place):Number(place.type==='pharm'?place.pharmacists:place.cap),capacity=place.type==='opd'||place.type==='lab'||place.type==='pharm'||place.type==='ward'||place.type==='wait'?count(configuredCapacity):null,occupancy=place.type==='ward'?occupiedBeds:place.type==='wait'?snapshot.patients.filter(patient=>patient.placeId===place.id&&patient.status!=='discharged').length:inService,availableCapacity=capacity===null?null:Math.max(0,capacity-occupancy),utilizationPercent=capacity?occupancy/capacity*100:null,periods=departmentWaits.get(place.id)||[],averageWaitingSeconds=periods.length?periods.reduce((sum,value)=>sum+value,0)/periods.length:0,ratio=Math.max(1,Number(place.ratio)||1),staffedAdmissionCapacity=place.type==='ward'?Math.min(totalBeds,onShiftStaffUnits*ratio):0;return{placeId:place.id,name:place.name,type:place.type,queueLength,inService,capacity,occupancy,availableCapacity,utilizationPercent,averageWaitingSeconds,waitingPeriods:periods.length,staffRole,assignedStaffUnits,onShiftStaffUnits,busyStaffUnits,availableStaffUnits,admittedPatients,totalBeds,occupiedBeds,availableBeds:Math.max(0,totalBeds-occupiedBeds),staffedAdmissionCapacity}});

 const services=new Map<number,{start:number;staffId:number|undefined}>(),serviceSeconds=new Map<number,number>();
 for(const event of events){if(event.patientId===null)continue;if(event.type==='service-start'){services.set(event.patientId,{start:event.time,staffId:event.staffId})}else if(event.type==='service-finish'){const service=services.get(event.patientId);if(!service)continue;const elapsed=Math.max(0,event.time-service.start);if(service.staffId!==undefined)serviceSeconds.set(service.staffId,(serviceSeconds.get(service.staffId)||0)+elapsed);services.delete(event.patientId)}}
 for(const service of services.values()){const currentElapsed=Math.max(0,endTime-service.start);if(service.staffId!==undefined)serviceSeconds.set(service.staffId,(serviceSeconds.get(service.staffId)||0)+currentElapsed)}
 const staffUtilization:StaffUtilizationMetric[]=[];
 for(const person of model.staff){if(!serviceRoles.includes(person.role))continue;const place=model.places.find(item=>item.id===Number(person.assigned));if(!place||placeServiceRole[place.type]!==person.role)continue;const units=count(person.count),availableSeconds=onShiftSeconds(startTime,endTime,person.shift)*units,worked=serviceSeconds.get(person.id)||0;staffUtilization.push({staffId:person.id,name:person.name,role:person.role,placeId:place.id,placeName:place.name,serviceSeconds:worked,availableSeconds,staffUnits:units,utilizationPercent:availableSeconds>0?worked/availableSeconds*100:null})}

 const wards:WardStaffingMetric[]=model.places.filter(place=>place.type==='ward').map(place=>{const totalBeds=bedCount(place),occupiedBeds=snapshot.patients.filter(patient=>patient.status==='admitted'&&patient.placeId===place.id).length,nursesOnShift=staffUnits(activeStaff(model,place,endTime,'nurse')),ratio=Math.max(1,Number(place.ratio)||1);return{placeId:place.id,name:place.name,totalBeds,occupiedBeds,availableBeds:Math.max(0,totalBeds-occupiedBeds),nursesOnShift,staffedBedCapacity:Math.min(totalBeds,nursesOnShift*ratio)}});
 const totalBeds=wards.reduce((sum,ward)=>sum+ward.totalBeds,0),occupiedBeds=wards.reduce((sum,ward)=>sum+ward.occupiedBeds,0),availableBeds=Math.max(0,totalBeds-occupiedBeds),occupancyPercent=totalBeds?occupiedBeds/totalBeds*100:0;
 const history:OccupancyPoint[]=[{time:startTime,occupiedBeds:0,occupancyPercent:0}];let timelineOccupied=0;
 for(const event of events){if(event.placeId===null)continue;const ward=model.places.find(place=>place.id===event.placeId)?.type==='ward';if(!ward)continue;if(event.type==='admission')timelineOccupied++;else if(event.type==='bed-release')timelineOccupied=Math.max(0,timelineOccupied-1);else continue;const point={time:event.time,occupiedBeds:timelineOccupied,occupancyPercent:totalBeds?timelineOccupied/totalBeds*100:0};const last=history[history.length-1];if(last.time===point.time)history[history.length-1]=point;else history.push(point)}
 if(history[history.length-1].time<endTime)history.push({time:endTime,occupiedBeds:timelineOccupied,occupancyPercent:totalBeds?timelineOccupied/totalBeds*100:0});
 let occupiedArea=0;for(let i=0;i<history.length-1;i++)occupiedArea+=history[i].occupiedBeds*Math.max(0,history[i+1].time-history[i].time);const elapsed=endTime-startTime,timeWeightedOccupancyPercent=totalBeds&&elapsed?occupiedArea/(elapsed*totalBeds)*100:0;
 return{time:endTime,counts,waiting,lengthOfStay,patientFlow,departments,staffUtilization,wards,beds:{totalBeds,occupiedBeds,availableBeds,occupancyPercent,timeWeightedOccupancyPercent,history}};
}

export function formatMetricSeconds(seconds:number):string {if(seconds<60)return`${seconds.toFixed(seconds%1?1:0)} s`;const minutes=seconds/60;if(minutes<60)return`${minutes.toFixed(minutes%1?1:0)} min`;const hours=minutes/60;return`${hours.toFixed(hours%1?1:0)} h`;}
