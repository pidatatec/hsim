import type { Model, Place, Staff } from '../types/model';
const HOUR=3600, DAY=86400;
export function isStaffOnShift(staff:Pick<Staff,'shift'>,time:number):boolean {
 const hour=((Math.floor(time/HOUR)%24)+24)%24, shift=(staff.shift||'all').toLowerCase();
 if(shift==='all')return true;
 const windows:Record<string,[number,number]>={morning:[6,14],day:[8,16],evening:[14,22],night:[22,6]};
 const w=windows[shift];return !!w&&(w[0]<w[1]?hour>=w[0]&&hour<w[1]:hour>=w[0]||hour<w[1]);
}
export function activeStaff(model:Model,place:Place,time:number,role:Staff['role']):Staff[]{return model.staff.filter(s=>s.role===role&&s.assigned!=null&&Number(s.assigned)===place.id&&isStaffOnShift(s,time)&&s.count>0)}
export function staffUnits(staff:Staff[]):number{return staff.reduce((n,s)=>n+Math.max(0,Math.floor(Number(s.count)||0)),0)}
export function hasStaffServiceRange(staff:Staff):boolean {const min=Number(staff.min),max=Number(staff.max);return Number.isFinite(min)&&Number.isFinite(max)&&min>=0&&max>=0&&(min>0||max>0)}
export function staffEfficiencyMultiplier(staff:Staff):number{return staff.efficiency==='high'?.8:staff.efficiency==='low'?1.25:1;}
export function staffServiceSeconds(staff:Staff,random:()=>number):number { const scale=staff.role==='doctor'||staff.role==='nurse'?60:1,rawMin=Math.max(0,Number(staff.min)||0),rawMax=Math.max(rawMin,Number(staff.max)||rawMin),min=rawMin*scale,max=rawMax*scale;return Math.max(1,(min+(max-min)*random())*staffEfficiencyMultiplier(staff)); }
export function placeAverageServiceSeconds(place:Place):number {if(place.type==='pharm')return 300;const average=Number(place.avg);return Math.max(1,(Number.isFinite(average)&&average>0?average:1)*60);}
export function serviceDurationSeconds(place:Place,staff:Staff|undefined,random:()=>number):number {if(staff&&hasStaffServiceRange(staff))return staffServiceSeconds(staff,random);const fallback=placeAverageServiceSeconds(place);return staff?Math.max(1,fallback*staffEfficiencyMultiplier(staff)):fallback;}
export function selectAvailableStaff(staff:Staff[],busyUnits:ReadonlyMap<number,number>):Staff|undefined {return staff.filter(person=>Math.floor(Number(person.count)||0)>(busyUnits.get(person.id)||0)).sort((a,b)=>(busyUnits.get(a.id)||0)/Math.max(1,Math.floor(Number(a.count)||0))-(busyUnits.get(b.id)||0)/Math.max(1,Math.floor(Number(b.count)||0))||a.id-b.id)[0];}
export const DAY_SECONDS=DAY;
