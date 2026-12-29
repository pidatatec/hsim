import type { Model } from './model';

export function removeStaffFromModel(model:Model,staffId:number):Model {
 return {...model,staff:model.staff.filter(person=>person.id!==staffId)};
}
