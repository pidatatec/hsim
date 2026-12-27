import type { QueueManager } from './simulationTypes';
export const createQueueManager=():QueueManager=>({queues:new Map()});
export function enqueue(q:QueueManager,placeId:number,patientId:number):void {const list=q.queues.get(placeId)||[];if(!list.includes(patientId))q.queues.set(placeId,[...list,patientId]);}
export function dequeue(q:QueueManager,placeId:number,patientId?:number):number|null {const list=q.queues.get(placeId)||[];if(!list.length)return null;const index=patientId===undefined?0:list.indexOf(patientId);if(index<0)return null;const [id]=list.splice(index,1);if(list.length)q.queues.set(placeId,list);else q.queues.delete(placeId);return id;}
export function queueLength(q:QueueManager,placeId:number):number{return Math.max(0,q.queues.get(placeId)?.length||0);}
