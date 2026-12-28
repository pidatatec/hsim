import type { Role, Staff } from '../../types/model';

export type StaffFilter = Role | 'all';
export const staffEmptyState:Record<StaffFilter,{title:string;description:string;action:string}>={
 all:{title:'No staff added',description:'Choose a staff role to add a member to your hospital team.',action:'Add staff'},
 doctor:{title:'No doctors added',description:'Add doctors and assign them to OPD or ward services.',action:'Add doctor'},
 nurse:{title:'No nurses added',description:'Add nurses and assign them to wards, OPDs or laboratories.',action:'Add nurse'},
 tech:{title:'No technicians added',description:'Add technicians and assign them to laboratory services.',action:'Add technician'},
 admin:{title:'No admins added',description:'Add admins and assign them to pharmacies or department support.',action:'Add admin'},
};
export function filterStaff(staff:Staff[],filter:StaffFilter):Staff[]{return filter==='all'?staff:staff.filter(person=>person.role===filter);}
