import type { Model, Place } from '../types/model';
import { reachablePlaces } from './patientFlow';
export function seededRandom(seed:number):()=>number {let state=(Number(seed)>>>0)||1;return()=>{state=(state+0x6d2b79f5)|0;let t=state;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296;};}
export function activeGenerator(place:Place,time:number):boolean {const from=Math.max(0,Math.min(24,Number(place.from??0))),to=Math.max(0,Math.min(24,Number(place.to??24)));const hour=((time/3600)%24+24)%24;return from===to?false:from<to?hour>=from&&hour<to:hour>=from||hour<to;}
export function nextArrivalSeconds(place:Place,random:()=>number):number {const min=Math.max(1,Number(place.min)||60),max=Math.max(min,Number(place.max)||min);return Math.max(1,min+(max-min)*random());}
export function configuredWaitingRoom(model:Model,generator:Place):Place|undefined {const id=Number(generator.waitRoom);return model.places.find(p=>p.type==='wait'&&p.id===id)||undefined;}
/** Honors an explicit generator selection; otherwise follows the UI's "None (nearest)" setting. */
export function entryWaitingRoom(model:Model,generator:Place):Place|undefined {return configuredWaitingRoom(model,generator)||reachablePlaces(model,generator.id,'wait')[0];}
export function waitingRoomCapacity(place:Place):number {return(place.groups||[]).reduce((total,group)=>total+Math.max(0,Math.floor(Number(group.rows)||0))*Math.max(0,Math.floor(Number(group.cols)||0)),0);}
