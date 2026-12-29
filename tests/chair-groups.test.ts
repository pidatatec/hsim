import { appendDimensionGroup, createDimensionGroup, groupMarkerPositions, groupSeatCount } from '../src/components/canvas/groupLayout';
import { emptyModel, type Group } from '../src/types/model';
import { loadAutosavedModel, saveAutosavedModel } from '../src/types/modelValidation';

function assert(condition: unknown, message: string): asserts condition { if (!condition) throw new Error(message); }
class MemoryStorage { private values = new Map<string, string>(); getItem(key:string):string|null{return this.values.get(key)??null} setItem(key:string,value:string):void{this.values.set(key,value)} }

export function runChairGroupTests(): void {
  const dimensions: Array<[number, number, number]> = [[3,4,12],[5,5,25],[10,10,100]];
  let groups: Group[] = [];
  for (const [rows, cols, expected] of dimensions) {
    const group = createDimensionGroup(`Chairs ${rows} by ${cols}`, String(rows), String(cols), 1.5);
    assert(group?.rows === rows && group.cols === cols, `the ${rows} by ${cols} input values are saved without replacing them with defaults`);
    groups = appendDimensionGroup(groups, group);
    assert(groupSeatCount([group]) === expected, `${rows} by ${cols} creates ${expected} chairs`);
    const markers = groupMarkerPositions([group], 220, 140);
    assert(markers.length === expected, `canvas layout creates exactly ${expected} markers for ${rows} by ${cols}`);
    assert(new Set(markers.map(marker => marker.x)).size === cols && new Set(markers.map(marker => marker.y)).size === rows, `canvas positions preserve the ${rows} by ${cols} chair grid`);
    assert(markers.every(marker => marker.x >= 6 && marker.x <= 214 && marker.y >= 6 && marker.y <= 134), 'chair and patient seat positions stay within the configured waiting-room area');
  }
  assert(groups.length === 3 && groups.map(group => `${group.rows}x${group.cols}`).join(',') === '3x4,5x5,10x10', 'adding another group preserves the existing groups and their dimensions');
  assert(createDimensionGroup('Bad', '', '10', 1.5) === null && createDimensionGroup('Bad', '2.5', '10', 1.5) === null, 'missing and fractional dimensions cannot be added as chair groups');
  const model = emptyModel();
  model.places = [{ id: 2, type: 'wait', name: 'Reception', x: 10, y: 20, w: 22, h: 14, groups }];
  const storage = new MemoryStorage();
  assert(saveAutosavedModel(storage, model).model !== null, 'waiting room with dimensioned chair groups saves as a valid model');
  const reopened = loadAutosavedModel(storage);
  assert(reopened.model?.places[0].groups.map(group => `${group.name}:${group.rows}x${group.cols}`).join('|') === groups.map(group => `${group.name}:${group.rows}x${group.cols}`).join('|'), 'save and reopen preserves each chair group name, rows and columns');
  assert(groupMarkerPositions(reopened.model!.places[0].groups, 220, 140).length === 137, 'reopened waiting room canvas renders the saved total of 137 chairs');
}
