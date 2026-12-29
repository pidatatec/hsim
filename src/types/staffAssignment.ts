import type { Place, Role, Staff } from './model';

const eligiblePlaceTypes:Record<Role,Place['type'][]>={doctor:['opd'],nurse:['ward'],tech:['lab'],admin:['pharm']};
export function isRoleEligibleAtPlace(role:Role,place:Place):boolean{return eligiblePlaceTypes[role].includes(place.type);}
export function placesForStaffRole(places:Place[],role:Role):Place[]{return places.filter(place=>eligiblePlaceTypes[role].includes(place.type));}
export function findEligibleStaffPlace(places:Place[],role:Role,name:string):Place|undefined {const query=name.trim().toLocaleLowerCase();return query?placesForStaffRole(places,role).find(place=>place.name.trim().toLocaleLowerCase()===query):undefined;}

export function parseAssignedPlaceId(value:FormDataEntryValue|null):number|null {
 if(typeof value!=='string'||value.trim()==='')return null;
 const id=Number(value);
 return Number.isSafeInteger(id)?id:null;
}
export function resolveStaffAssignment(role:Role,requestedId:number|null,currentId:number|null|undefined,places:Place[]):number|null {
 if(requestedId===null)return null;
 if(currentId!=null&&Number(currentId)===requestedId)return requestedId;
 if(places.some(place=>place.id===requestedId&&isRoleEligibleAtPlace(role,place)))return requestedId;
 return currentId==null?null:Number(currentId);
}
export function resolveAssignedPlaceName(staff:Pick<Staff,'assigned'>,places:Place[]):string {
 if(staff.assigned===null||staff.assigned===undefined)return'Unassigned';
 return places.find(place=>place.id===Number(staff.assigned))?.name??`Unavailable place (${staff.assigned})`;
}
export function assignStaffSelection(staff:Staff[],role:Role,selection:string,placeId:number,places?:Place[]):Staff[]{
 const eligiblePlace=places?.find(place=>place.id===placeId&&isRoleEligibleAtPlace(role,place));
 if(places&&(!eligiblePlace||!Number.isSafeInteger(placeId)))return staff;
 return staff.map(person=>{const selected=selection==='all'||(selection==='unassigned'&&person.assigned==null)||(selection.startsWith('s')&&person.id===Number(selection.slice(1)));return person.role===role&&selected?{...person,assigned:placeId}:person;});
}
export function autoAssignUnassignedStaff(staff:Staff[],places:Place[]):Staff[]{
 const indexes:Record<Role,number>={doctor:0,nurse:0,tech:0,admin:0};
 return staff.map(person=>{if(person.assigned!=null)return person;const choices=placesForStaffRole(places,person.role);if(!choices.length)return person;const selected=choices[indexes[person.role]++%choices.length];return{...person,assigned:selected.id};});
}
export function normalizeStaffAssignments(staff:Staff[]):Staff[]{return staff.map(person=>{const raw:unknown=person.assigned;if(raw==null||(typeof raw==='string'&&raw.trim()==='')||(typeof raw!=='number'&&typeof raw!=='string'))return{...person,assigned:null};const id=Number(raw);return{...person,assigned:Number.isSafeInteger(id)?id:null};});}
