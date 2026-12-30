import { assignStableQueueSeats, consultationWaitingPositions, shouldUseQueueSeat, spreadPatientMarkers, staffSymbolForRole } from '../src/components/canvas/simulationPresentation';
import { capacityMarkerPositions } from '../src/components/canvas/groupLayout';
import type { Role } from '../src/types/model';
import { createSimulationEngine } from '../src/simulation/simulationEngine';
import { emptyModel } from '../src/types/model';

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

export function runSimulationPresentationTests(): void {
  const source = [{ id: 1, x: 20, y: 20 }, { id: 2, x: 20, y: 20 }, { id: 3, x: 24, y: 22 }, { id: 4, x: 80, y: 80 }];
  const positions = spreadPatientMarkers(source, 18);
  assert(positions.length === source.length && positions.every((position, index) => position.id === source[index].id), 'marker layout preserves every patient and their stable ID order');
  for (let left = 0; left < positions.length; left++) for (let right = left + 1; right < positions.length; right++) {
    const distance = Math.hypot(positions[left].x - positions[right].x, positions[left].y - positions[right].y);
    assert(distance >= 18, 'co-located and nearby patient symbols receive non-overlapping positions');
  }
  assert(source.every((position, index) => position.x === [20, 20, 24, 80][index]), 'visual layout does not mutate simulation patient coordinates');
  const opdQueue = consultationWaitingPositions(120, 80, 5, 20);
  assert(opdQueue.length === 5 && opdQueue.every(position => position.x >= 0 && position.x <= 120 && position.y >= 0 && position.y <= 80), 'OPD queue markers remain inside the consultation-room bounds');
  assert(new Set(opdQueue.map(position => `${position.x},${position.y}`)).size === opdQueue.length, 'multiple queued patients receive distinct positions inside the consultation room');
  const firstQueue = [9, 10, 11, 12], firstSeats = assignStableQueueSeats(firstQueue, new Map(), 50), rerenderSeats = assignStableQueueSeats(firstQueue, firstSeats, 50);
  assert(firstQueue.every(id => firstSeats.get(id) === rerenderSeats.get(id)), 'repeated canvas renders preserve each waiting patient’s seat');
  assert(firstQueue.every((id,index)=>firstSeats.get(id)===index), 'waiting patients receive seats in FIFO order');
  const afterLeave = assignStableQueueSeats([9, 11, 12], rerenderSeats, 50), afterArrival = assignStableQueueSeats([9, 11, 12, 13], afterLeave, 50);
  assert(afterLeave.get(9) === firstSeats.get(9) && afterLeave.get(11) === firstSeats.get(11) && afterLeave.get(12) === firstSeats.get(12), 'removing a patient leaves all other waiting patients in their assigned seats');
  assert(afterArrival.get(13) === 4 && afterArrival.get(11) === firstSeats.get(11), 'a new patient takes the next seat in queue order without shifting existing patients');
  assert(shouldUseQueueSeat({x:5,y:5},{x:5,y:5},.2)&&!shouldUseQueueSeat({x:1,y:1},{x:5,y:5},.2)&&shouldUseQueueSeat({x:1,y:1},{x:5,y:5},1), 'stationary waiters keep their seat during render transitions while newly arriving patients finish moving');
  const manyIds = Array.from({ length: 50 }, (_, index) => index + 100), manySeats = assignStableQueueSeats(manyIds, new Map(), 200), manyPositions = manyIds.map(id => capacityMarkerPositions(200, 240, 160)[manySeats.get(id)!]);
  assert(new Set(manyIds.map(id => manySeats.get(id))).size === 50 && new Set(manyIds.map((id, index) => `${manyPositions[index].x},${manyPositions[index].y}`)).size === 50, '50 waiting patients receive distinct stable positions and retain their patient ID mapping');
  assert(manyPositions.every(position => position.x >= 0 && position.x <= 240 && position.y >= 0 && position.y <= 160), 'large waiting queues remain inside department boundaries');
  for(let left=0;left<manyPositions.length;left++)for(let right=left+1;right<manyPositions.length;right++)assert(Math.hypot(manyPositions[left].x-manyPositions[right].x,manyPositions[left].y-manyPositions[right].y)>=8,'dense waiting layouts keep patient marker centers far enough apart to avoid circle overlap');
  const reception = emptyModel();reception.settings={startHour:7,pLab:0,pPharm:0,pAdmit:0,walk:100,seed:12};reception.places=[{id:1,type:'gen',name:'Generator',x:0,y:0,w:0,h:0,groups:[],min:1,max:1,from:0,to:24,waitRoom:2},{id:2,type:'wait',name:'Reception',x:1,y:0,w:24,h:14,groups:[{name:'Seats',rows:5,cols:10,pitch:1}]},{id:3,type:'opd',name:'OPD',x:26,y:0,w:20,h:14,groups:[],cap:1},{id:4,type:'sink',name:'Exit',x:48,y:0,w:0,h:0,groups:[]}];reception.links=[{a:1,b:2},{a:2,b:3},{a:3,b:4}];const receptionEngine=createSimulationEngine(reception);let tickSnapshot=receptionEngine.step(1),tickSeats=new Map<number,number>();for(let tick=0;tick<30;tick++){const ids=tickSnapshot.queues[2]??[];tickSeats=assignStableQueueSeats(ids,tickSeats,50);const saved=new Map(tickSeats);tickSnapshot=receptionEngine.step(1);const current=assignStableQueueSeats(tickSnapshot.queues[2]??[],saved,50);assert([...saved].every(([id,seat])=>!tickSnapshot.queues[2]?.includes(id)||current.get(id)===seat),'simulation ticks preserve the same Reception seat for every patient who remains waiting');tickSeats=current}
  const roles: Role[] = ['doctor', 'nurse', 'tech', 'admin'];
  const symbols = roles.map(staffSymbolForRole);
  assert(new Set(symbols).size === roles.length, 'doctor, nurse, technician and admin have distinct staff symbols');
  assert(symbols.join(',') === 'doctor,nurse,technician,admin', 'staff symbol mapping remains stable for all supported roles');
}
