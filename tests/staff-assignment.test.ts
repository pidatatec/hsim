import { emptyModel, type Model, type Place, type Role, type Staff } from '../src/types/model';
import { assignStaffSelection, parseAssignedPlaceId, resolveAssignedPlaceName } from '../src/types/staffAssignment';
function assert(condition:unknown,message:string):asserts condition{if(!condition)throw new Error(message)}
const place=(id:number,type:Place['type'],name:string):Place=>({id,type,name,x:0,y:0,w:10,h:10,groups:[]});
const staff=(id:number,role:Role,assigned:number|null):Staff=>({id,role,name:`${role}-${id}`,assigned,count:1,shift:'all',min:1,max:2,efficiency:'normal'});
export function runStaffAssignmentTests():void {
 const model:Model=emptyModel();model.places=[place(0,'opd','OPD'),place(20,'ward','Ward'),place(30,'lab','Lab'),place(40,'pharm','Pharmacy')];
 const cases:[[Role,number],[Role,number],[Role,number],[Role,number],[Role,number]]=[['doctor',0],['doctor',20],['nurse',20],['tech',30],['admin',40]];
 model.staff=cases.map(([role,id],index)=>({...staff(index+1,role,parseAssignedPlaceId(String(id))),assigned:parseAssignedPlaceId(String(id))}));
 assert(model.staff[0].assigned===0,'OPD place ID zero is retained');assert(resolveAssignedPlaceName(model.staff[0],model.places)==='OPD','assignment resolves ID to place name');
 const edited={...model.staff[0],assigned:parseAssignedPlaceId('20')};model.staff[0]=edited;assert(resolveAssignedPlaceName(edited,model.places)==='Ward','editing changes OPD assignment to Ward');
 assert(parseAssignedPlaceId('')===null&&parseAssignedPlaceId(null)===null,'empty assignment values become null');
 const reloaded=JSON.parse(JSON.stringify(model)) as Model;for(let i=0;i<cases.length;i++)assert(reloaded.staff[i].assigned===model.staff[i].assigned,'assignment survives model JSON save and reload');
 assert(resolveAssignedPlaceName(staff(9,'doctor',null),model.places)==='Unassigned','null assignment displays Unassigned');assert(resolveAssignedPlaceName(staff(9,'doctor',99),model.places)==='Unavailable place (99)','unknown IDs are not mislabeled as Unassigned');
 const assignmentMenu=[staff(20,'doctor',null),staff(21,'doctor',0),staff(22,'nurse',null)];const assignedUnassigned=assignStaffSelection(assignmentMenu,'doctor','unassigned',20);assert(assignedUnassigned[0].assigned===20&&assignedUnassigned[1].assigned===0&&assignedUnassigned[2].assigned===null,'Assignments menu changes only unassigned matching-role staff');const assignedOne=assignStaffSelection(assignmentMenu,'doctor','s21',20);assert(assignedOne[1].assigned===20&&assignedOne[0].assigned===null,'Assignments menu can target one staff member');
}
