import { filterStaff, staffEmptyState } from '../src/components/staff/staffEmptyState';
import type { Staff } from '../src/types/model';
function assert(condition:unknown,message:string):asserts condition{if(!condition)throw new Error(message)}
export function runStaffEmptyStateTests():void {
 const expected={all:['No staff added','Add staff'],doctor:['No doctors added','Add doctor'],nurse:['No nurses added','Add nurse'],tech:['No technicians added','Add technician'],admin:['No admins added','Add admin']} as const;
 for(const [filter,[title,action]] of Object.entries(expected)){const copy=staffEmptyState[filter as keyof typeof staffEmptyState];assert(copy.title===title,`${filter} empty-state title`);assert(copy.action===action,`${filter} empty-state action`);assert(copy.description.trim().length>0,`${filter} empty-state description`)}
 const staff=[...(['doctor','nurse','tech','admin'] as const).map((role,index)=>({id:index+1,role,name:role,assigned:null,count:1,shift:'all',min:1,max:2,efficiency:'normal'} as Staff))];
 assert(filterStaff(staff,'all').length===4,'All should show every role');for(const role of ['doctor','nurse','tech','admin'] as const){const matching=filterStaff(staff,role);assert(matching.length===1&&matching[0].role===role,`${role} filter should show only matching records`)}
}
