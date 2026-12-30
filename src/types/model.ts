export type PlaceType='gen'|'opd'|'ward'|'wait'|'lab'|'pharm'|'sink';
export type Role='doctor'|'nurse'|'tech'|'admin';
export interface Group {name:string;rows:number;cols:number;pitch:number}
export interface Place {id:number;type:PlaceType;name:string;x:number;y:number;w:number;h:number;groups:Group[];[key:string]:unknown}
export interface Staff {id:number;role:Role;name:string;group?:string;assigned:number|null;count:number;shift:string;spec?:string;category?:string;min:number;max:number;efficiency:string;[key:string]:unknown}
export interface Link {a:number;b:number}
export type TreatmentDepartment='lab'|'pharm'|'ward';
export interface Model {format:string;name:string;places:Place[];staff:Staff[];links:Link[];dxf:unknown[];settings:{startHour:number;pLab:number;pPharm:number;pAdmit:number;walk:number;seed:number;treatmentOrder?:TreatmentDepartment[]}}
export const roleNames:Record<Role,string>={doctor:'Doctors',nurse:'Nurses',tech:'Technicians',admin:'Admins'};
export const placeNames:Record<PlaceType,string>={gen:'Patient generator',opd:'OPD',ward:'Ward',wait:'Waiting room',lab:'Lab',pharm:'Pharmacy',sink:'Sink / exit'};
export const colors:Record<PlaceType,string>={gen:'#da554c',opd:'#16877f',ward:'#4b64d4',wait:'#c58319',lab:'#8051bd',pharm:'#388b55',sink:'#6a7b86'};
export const emptyModel=():Model=>({format:'HSIM-2D',name:'Untitled hospital',places:[],staff:[],links:[],dxf:[],settings:{startHour:6,pLab:.35,pPharm:.6,pAdmit:.12,walk:1.2,seed:42}});

