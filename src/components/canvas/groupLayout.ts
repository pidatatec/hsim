import type { Group } from '../../types/model';

export function createDimensionGroup(name: string, rowsValue: string | number, columnsValue: string | number, pitch: number): Group | null {
  const rows = typeof rowsValue === 'string' && rowsValue.trim() === '' ? NaN : Number(rowsValue);
  const cols = typeof columnsValue === 'string' && columnsValue.trim() === '' ? NaN : Number(columnsValue);
  if (!Number.isSafeInteger(rows) || rows < 1 || !Number.isSafeInteger(cols) || cols < 1 || !Number.isFinite(pitch) || pitch <= 0) return null;
  return { name: name.trim(), rows, cols, pitch };
}

export function appendDimensionGroup(groups: readonly Group[], group: Group): Group[] {
  return [...groups, { ...group }];
}

export function groupSeatCount(groups: readonly Group[]): number {
  return groups.reduce((total, group) => total + Math.max(0, Math.floor(Number(group.rows) || 0)) * Math.max(0, Math.floor(Number(group.cols) || 0)), 0);
}

/** Creates one canvas marker position per saved group seat, without clipping the count. */
export function groupMarkerPositions(groups: readonly Group[], width: number, height: number, inset = 6): Array<{ x: number; y: number }> {
  const totalColumns = groups.reduce((total, group) => total + Math.max(0, Math.floor(Number(group.cols) || 0)), 0);
  if (totalColumns === 0) return [];
  const innerWidth = Math.max(0, width - inset * 2), innerHeight = Math.max(0, height - inset * 2);
  let columnOffset = 0;
  const positions: Array<{ x: number; y: number }> = [];
  for (const group of groups) {
    const rows = Math.max(0, Math.floor(Number(group.rows) || 0)), cols = Math.max(0, Math.floor(Number(group.cols) || 0));
    for (let row = 0; row < rows; row++) for (let col = 0; col < cols; col++) positions.push({
      x: inset + (columnOffset + col + .5) * innerWidth / totalColumns,
      y: inset + (row + .5) * innerHeight / Math.max(1, rows),
    });
    columnOffset += cols;
  }
  return positions;
}

export function capacityMarkerPositions(count: number, width: number, height: number, inset = 6): Array<{ x: number; y: number }> {
  const safeCount = Math.max(0, Math.floor(Number(count) || 0));
  if (!safeCount) return [];
  const innerWidth = Math.max(0, width - inset * 2), innerHeight = Math.max(0, height - inset * 2);
  const columns = Math.max(1, Math.ceil(Math.sqrt(safeCount * (innerWidth || 1) / (innerHeight || 1))));
  const rows = Math.ceil(safeCount / columns);
  return Array.from({ length: safeCount }, (_, index) => ({
    x: inset + ((index % columns) + .5) * innerWidth / columns,
    y: inset + (Math.floor(index / columns) + .5) * innerHeight / rows,
  }));
}
