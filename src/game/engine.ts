import { nextRandom } from './rng';

export type Dir = 'up' | 'down' | 'left' | 'right';
export const SIZE = 4;

export interface Tile {
  id: number;
  value: number;
  row: number;
  col: number;
  /** ids of the two tiles that merged into this one (only on the move that created it) */
  mergedFrom?: [number, number];
  isNew?: boolean;
}

export interface MoveOutcome {
  tiles: Tile[];
  /** consumed tiles, positioned at their merge target so they can animate into it */
  ghosts: Tile[];
  moved: boolean;
  /** base score: sum of merged tile values (classic 2048 scoring) */
  gained: number;
  /** values of tiles created by merges this move */
  merges: number[];
  /** merged tiles (for effects) */
  mergedTiles: Tile[];
  nextId: number;
}

const clean = (t: Tile): Tile => ({ id: t.id, value: t.value, row: t.row, col: t.col });

/** Returns lines of cell coordinates, each ordered from the edge tiles move toward. */
function lines(dir: Dir, size: number): Array<Array<[number, number]>> {
  const out: Array<Array<[number, number]>> = [];
  for (let i = 0; i < size; i++) {
    const line: Array<[number, number]> = [];
    for (let j = 0; j < size; j++) {
      switch (dir) {
        case 'left': line.push([i, j]); break;
        case 'right': line.push([i, size - 1 - j]); break;
        case 'up': line.push([j, i]); break;
        case 'down': line.push([size - 1 - j, i]); break;
      }
    }
    out.push(line);
  }
  return out;
}

export function toGrid(tiles: Tile[], size = SIZE): (Tile | null)[][] {
  const grid: (Tile | null)[][] = Array.from({ length: size }, () => Array<Tile | null>(size).fill(null));
  for (const t of tiles) grid[t.row][t.col] = t;
  return grid;
}

export function move(tiles: Tile[], dir: Dir, nextId: number, size = SIZE): MoveOutcome {
  const grid = toGrid(tiles, size);
  const result: Tile[] = [];
  const ghosts: Tile[] = [];
  const merges: number[] = [];
  const mergedTiles: Tile[] = [];
  let gained = 0;
  let moved = false;
  let id = nextId;

  for (const line of lines(dir, size)) {
    const items = line.map(([r, c]) => grid[r][c]).filter((t): t is Tile => t !== null);
    const placed: Array<{ tile: Tile; merged: boolean }> = [];
    for (const t of items) {
      const last = placed[placed.length - 1];
      if (last && !last.merged && last.tile.value === t.value) {
        // merge: each tile may only take part in one merge per move
        const value = t.value * 2;
        last.tile = { id: id++, value, row: 0, col: 0, mergedFrom: [last.tile.id, t.id] };
        last.merged = true;
        ghosts.push(clean(items.find((x) => x.id === last.tile.mergedFrom![0])!), clean(t));
        gained += value;
        merges.push(value);
      } else {
        placed.push({ tile: clean(t), merged: false });
      }
    }
    placed.forEach((p, idx) => {
      const [r, c] = line[idx];
      const nt = { ...p.tile, row: r, col: c };
      if (p.merged) {
        mergedTiles.push(nt);
        // ghosts animate toward the merged position
        for (const g of ghosts) if (nt.mergedFrom!.includes(g.id)) { g.row = r; g.col = c; }
        moved = true;
      } else {
        const orig = grid.flat().find((x) => x && x.id === nt.id)!;
        if (orig.row !== r || orig.col !== c) moved = true;
      }
      result.push(nt);
    });
  }

  if (!moved) {
    return { tiles: tiles.map(clean), ghosts: [], moved: false, gained: 0, merges: [], mergedTiles: [], nextId };
  }
  return { tiles: result, ghosts, moved, gained, merges, mergedTiles, nextId: id };
}

export function emptyCells(tiles: Tile[], size = SIZE): Array<[number, number]> {
  const grid = toGrid(tiles, size);
  const cells: Array<[number, number]> = [];
  for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) if (!grid[r][c]) cells.push([r, c]);
  return cells;
}

/** Spawns a 2 (90%) or 4 (10%) on a random empty cell. Returns unchanged input when the board is full. */
export function spawn(tiles: Tile[], rng: number, nextId: number, size = SIZE): { tiles: Tile[]; rng: number; nextId: number; spawned: Tile | null } {
  const cells = emptyCells(tiles, size);
  if (cells.length === 0) return { tiles, rng, nextId, spawned: null };
  const [a, s1] = nextRandom(rng);
  const [b, s2] = nextRandom(s1);
  const [r, c] = cells[Math.floor(a * cells.length)];
  const tile: Tile = { id: nextId, value: b < 0.9 ? 2 : 4, row: r, col: c, isNew: true };
  return { tiles: [...tiles, tile], rng: s2, nextId: nextId + 1, spawned: tile };
}

export function canMove(tiles: Tile[], size = SIZE): boolean {
  if (tiles.length < size * size) return true;
  const grid = toGrid(tiles, size);
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const v = grid[r][c]!.value;
      if (c + 1 < size && grid[r][c + 1]!.value === v) return true;
      if (r + 1 < size && grid[r + 1][c]!.value === v) return true;
    }
  }
  return false;
}

export const maxTile = (tiles: Tile[]) => tiles.reduce((m, t) => Math.max(m, t.value), 0);

/** Helper for tests/debug: build tiles from a value matrix (0 = empty). */
export function fromMatrix(m: number[][]): Tile[] {
  const tiles: Tile[] = [];
  let id = 1;
  m.forEach((row, r) => row.forEach((v, c) => { if (v) tiles.push({ id: id++, value: v, row: r, col: c }); }));
  return tiles;
}

export function toMatrix(tiles: Tile[], size = SIZE): number[][] {
  const m = Array.from({ length: size }, () => Array(size).fill(0));
  for (const t of tiles) m[t.row][t.col] = t.value;
  return m;
}
