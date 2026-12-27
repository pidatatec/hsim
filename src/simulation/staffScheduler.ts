import type { Model, Place, Staff } from '../types/model';
const HOUR=3600, DAY=86400;
export function isStaffOnShift(staff:Pick<Staff,'shift'>,time:number):boolean {
 const hour=((Math.floor(time/HOUR)%24)+24)%24, shift=(staff.shift||'all').toLowerCase();
 if(shift==='all')return true;
 const windows:Record<string,[number,number]>={morning:[6,14],day:[8,16],evening:[14,22],night:[22,6]};
 const w=windows[shift];return !!w&&(w[0]<w[1]?hour>=w[0]&&hour<w[1]:hour>=w[0]||hour<w[1]);
}
export function activeStaff(model:Model,place:Place,time:number,role:Staff['role']):Staff[]{return model.staff.filter(s=>s.role===role&&s.assigned===place.id&&isStaffOnShift(s,time)&&s.count>0)}
export function staffUnits(staff:Staff[]):number{return staff.reduce((n,s)=>n+Math.max(0,Math.floor(Number(s.count)||0)),0)}
export function staffServiceSeconds(staff:Staff,random:()=>number):number { const scale=staff.role==='doctor'||staff.role==='nurse'?60:1;const min=Math.max(0,Number(staff.min)||0)*scale,max=Math.max(min,Number(staff.max)||min)*scale;const efficiency=staff.efficiency==='high'?.8:staff.efficiency==='low'?1.25:1;return Math.max(1,(min+(max-min)*random())*efficiency); }
export const DAY_SECONDS=DAY;
