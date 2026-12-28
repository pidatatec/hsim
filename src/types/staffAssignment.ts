import type { Place, Role, Staff } from './model';

export function parseAssignedPlaceId(value:FormDataEntryValue|null):number|null {
 if(typeof value!=='string'||value.trim()==='')return null;
 const id=Number(value);
 return Number.isSafeInteger(id)?id:null;
}
export function resolveAssignedPlaceName(staff:Pick<Staff,'assigned'>,places:Place[]):string {
 if(staff.assigned===null||staff.assigned===undefined)return'Unassigned';
 return places.find(place=>place.id===Number(staff.assigned))?.name??`Unavailable place (${staff.assigned})`;
}
export function assignStaffSelection(staff:Staff[],role:Role,selection:string,placeId:number):Staff[]{
 return staff.map(person=>{const selected=selection==='all'||(selection==='unassigned'&&person.assigned==null)||(selection.startsWith('s')&&person.id===Number(selection.slice(1)));return person.role===role&&selected?{...person,assigned:placeId}:person;});
}
