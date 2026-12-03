import { describe, expect, it } from 'vitest';
import { canMove, fromMatrix, move, spawn, toMatrix, emptyCells } from './engine';
import { applyMove, comboBonus, keepPlaying, newSession, tick, undo, summarize, Session } from './session';
import { getModeConfig, dailyObjective } from './modes';

const mv = (m: number[][], d: 'up' | 'down' | 'left' | 'right') => {
  const r = move(fromMatrix(m), d, 100);
  return { ...r, m: toMatrix(r.tiles) };
};

describe('merge algorithm', () => {
  it('slides and merges left', () => {
    const r = mv([[2, 2, 0, 0], [0, 4, 0, 4], [2, 0, 2, 2], [8, 8, 8, 8]], 'left');
    expect(r.m).toEqual([[4, 0, 0, 0], [8, 0, 0, 0], [4, 2, 0, 0], [16, 16, 0, 0]]);
    expect(r.gained).toBe(4 + 8 + 4 + 32);
    expect(r.merges.sort()).toEqual([16, 16, 4, 4, 8].sort());
  });
  it('never double merges (2,2,4 -> 4,4 not 8)', () => {
    expect(mv([[2, 2, 4, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]], 'left').m[0]).toEqual([4, 4, 0, 0]);
    expect(mv([[4, 4, 4, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]], 'left').m[0]).toEqual([8, 4, 0, 0]);
    expect(mv([[4, 4, 4, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]], 'right').m[0]).toEqual([0, 0, 4, 8]);
  });
  it('handles all directions', () => {
    const b = [[2, 0, 0, 2], [2, 0, 0, 0], [0, 0, 0, 0], [4, 0, 0, 2]];
    expect(mv(b, 'right').m).toEqual([[0, 0, 0, 4], [0, 0, 0, 2], [0, 0, 0, 0], [0, 0, 4, 2]]);
    expect(mv(b, 'up').m).toEqual([[4, 0, 0, 4], [4, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]);
    expect(mv(b, 'down').m).toEqual([[0, 0, 0, 0], [0, 0, 0, 0], [4, 0, 0, 0], [4, 0, 0, 4]]);
    expect(mv(b, 'left').m).toEqual([[4, 0, 0, 0], [2, 0, 0, 0], [0, 0, 0, 0], [4, 2, 0, 0]]);
  });
  it('reports no movement for invalid moves', () => {
    const r = mv([[2, 4, 8, 16], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]], 'left');
    expect(r.moved).toBe(false);
    expect(r.gained).toBe(0);
    expect(r.nextId).toBe(100);
  });
  it('produces ghosts positioned at the merge target and unique ids', () => {
    const r = mv([[0, 2, 0, 2], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]], 'left');
    expect(r.ghosts).toHaveLength(2);
    r.ghosts.forEach((g) => expect([g.row, g.col]).toEqual([0, 0]));
    const ids = r.tiles.map((t) => t.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(r.mergedTiles[0].mergedFrom).toEqual([2, 1].sort((a, b) => b - a).reverse());
  });
  it('detects game over', () => {
    expect(canMove(fromMatrix([[2, 4, 2, 4], [4, 2, 4, 2], [2, 4, 2, 4], [4, 2, 4, 2]]))).toBe(false);
    expect(canMove(fromMatrix([[2, 4, 2, 4], [4, 2, 4, 2], [2, 4, 2, 4], [4, 2, 4, 4]]))).toBe(true);
    expect(canMove(fromMatrix([[2, 4, 2, 4], [4, 2, 4, 2], [2, 4, 2, 4], [4, 2, 4, 0]]))).toBe(true);
  });
  it('spawns 2 or 4 on an empty cell only, deterministically', () => {
    const t = fromMatrix([[2, 4, 2, 4], [4, 2, 4, 2], [2, 4, 2, 4], [4, 2, 4, 0]]);
    const s = spawn(t, 42, 50);
    expect(s.spawned).toMatchObject({ row: 3, col: 3 });
    expect([2, 4]).toContain(s.spawned!.value);
    expect(spawn(t, 42, 50).spawned).toEqual(s.spawned);
    const full = spawn(s.tiles, 1, 51);
    expect(full.spawned).toBeNull();
    expect(emptyCells(s.tiles)).toHaveLength(0);
  });
});

function withBoard(s: Session, m: number[][]): Session {
  const tiles = fromMatrix(m);
  return { ...s, tiles, nextId: 100, maxTile: Math.max(...tiles.map((t) => t.value)) };
}

describe('session', () => {
  it('starts with two tiles', () => {
    expect(newSession(getModeConfig('classic')).tiles).toHaveLength(2);
  });
  it('scores merges, spawns exactly one tile per valid move and none on invalid moves', () => {
    let s = withBoard(newSession(getModeConfig('classic')), [[2, 2, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]);
    const a = applyMove(s, 'left');
    expect(a.session.score).toBe(4);
    expect(a.session.tiles).toHaveLength(2);
    expect(a.session.moves).toBe(1);
    s = withBoard(s, [[2, 4, 8, 16], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]);
    const b = applyMove(s, 'left');
    expect(b.events.moved).toBe(false);
    expect(b.session).toBe(s);
  });
  it('applies combo bonus on consecutive merging moves', () => {
    expect(comboBonus(100, 1)).toBe(0);
    expect(comboBonus(100, 2)).toBe(10);
    expect(comboBonus(100, 99)).toBe(50);
    let s = withBoard(newSession(getModeConfig('classic')), [[2, 2, 0, 0], [4, 4, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]);
    s = { ...s, combo: 1 };
    const r = applyMove(s, 'left');
    expect(r.events.combo).toBe(2);
    expect(r.session.score).toBe(12 + 1);
  });
  it('undo restores the previous state exactly', () => {
    const s0 = withBoard(newSession(getModeConfig('classic')), [[2, 2, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]);
    const s1 = applyMove(s0, 'left').session;
    const u = undo(s1);
    expect(toMatrix(u.tiles)).toEqual(toMatrix(s0.tiles));
    expect(u.score).toBe(0);
    expect(u.moves).toBe(0);
    expect(u.rng).toBe(s0.rng);
    expect(u.undosUsed).toBe(1);
    expect(undo(u)).toBe(u);
    // replay after undo is deterministic
    expect(toMatrix(applyMove(u, 'left').session.tiles)).toEqual(toMatrix(s1.tiles));
  });
  it('undo is unavailable in competitive modes', () => {
    const s0 = withBoard(newSession(getModeConfig('sprint')), [[2, 2, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]);
    const s1 = applyMove(s0, 'left').session;
    expect(s1.history).toHaveLength(0);
    expect(undo(s1)).toBe(s1);
  });
  it('classic victory at 2048 then continue', () => {
    const s0 = withBoard(newSession(getModeConfig('classic')), [[1024, 1024, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]);
    const r = applyMove(s0, 'left');
    expect(r.events.justWon).toBe(true);
    expect(r.session.status).toBe('won');
    expect(r.events.justEnded).toBe(false);
    expect(applyMove(r.session, 'right').events.moved).toBe(false);
    const k = keepPlaying(r.session);
    expect(k.status).toBe('playing');
    expect(applyMove(k, 'right').events.justWon).toBe(false);
    expect(summarize(k).won).toBe(true);
  });
  it('undo then replay is not credited again, peak tile survives undo', () => {
    const s0 = withBoard(newSession(getModeConfig('classic')), [[64, 64, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]);
    const r1 = applyMove(s0, 'left');
    expect(r1.events.credit).toBe(true);
    expect(r1.events.newPeak).toBe(128);
    const u = undo(r1.session);
    const r2 = applyMove(u, 'left');
    expect(r2.events.credit).toBe(false);
    expect(r2.events.newPeak).toBeNull();
    expect(r2.events.newMax).toBe(128); // board-relative value still reported for UI
    const r3 = applyMove(r2.session, 'right');
    expect(r3.events.credit).toBe(true);
  });
  it('undoing the winning move clears the 2048 flag', () => {
    const s0 = withBoard(newSession(getModeConfig('classic')), [[1024, 1024, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]);
    const won = applyMove(s0, 'left').session;
    expect(won.reached2048).toBe(true);
    const u = undo(won);
    expect(u.reached2048).toBe(false);
    expect(u.status).toBe('playing');
    expect(summarize(u).won).toBe(false);
  });
  it('keep playing on a locked board ends the game', () => {
    const s0 = withBoard(newSession(getModeConfig('classic')), [[2048, 4, 2, 4], [4, 2, 4, 2], [2, 4, 2, 4], [4, 2, 4, 2]]);
    const k = keepPlaying({ ...s0, status: 'won', reached2048: true });
    expect(k.status).toBe('over');
  });
  it('quit runs are flagged in the summary', () => {
    const s0 = newSession(getModeConfig('classic'));
    expect(summarize({ ...s0, status: 'over', endReason: 'quit' }).quit).toBe(true);
    expect(summarize({ ...s0, status: 'over', endReason: 'noMoves' }).quit).toBe(false);
  });
  it('game over when board locks', () => {
    const s0 = withBoard(newSession(getModeConfig('classic')), [[2, 4, 2, 4], [4, 2, 4, 2], [2, 4, 2, 4], [0, 8, 16, 32]]);
    // after moving left, the board has one free cell which gets filled -> may lock
    const r = applyMove({ ...s0, rng: 7 }, 'left');
    expect(r.session.tiles).toHaveLength(16);
    expect(r.session.status === 'over').toBe(r.events.justEnded);
  });
  it('time attack ends when the timer hits zero', () => {
    let s = newSession(getModeConfig('timeAttack'));
    expect(s.timeLeft).toBe(180);
    s = tick(s, 179.5);
    expect(s.status).toBe('playing');
    s = tick(s, 1);
    expect(s.status).toBe('over');
    expect(s.endReason).toBe('time');
  });
  it('move limit fails when moves run out and wins on target', () => {
    const cfg = getModeConfig('moveLimit');
    let s = withBoard(newSession(cfg), [[2, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]);
    s = { ...s, moves: cfg.moveLimit! - 1 };
    const r = applyMove(s, 'right');
    expect(r.session.status).toBe('over');
    expect(r.session.endReason).toBe('moves');
    const w = applyMove(withBoard(newSession(cfg), [[128, 128, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]), 'left');
    expect(w.session.status).toBe('won');
    expect(w.events.justEnded).toBe(true);
    expect(summarize(w.session).won).toBe(true);
  });
  it('sprint wins at target and records moves', () => {
    const cfg = getModeConfig('sprint', { sprintTarget: 1024 });
    expect(cfg.key).toBe('sprint-1024');
    const w = applyMove({ ...withBoard(newSession(cfg), [[512, 512, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]), moves: 400 }, 'left');
    expect(w.session.status).toBe('won');
    expect(summarize(w.session).moves).toBe(401);
  });
  it('endless never shows a victory screen', () => {
    const r = applyMove(withBoard(newSession(getModeConfig('endless')), [[1024, 1024, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]), 'left');
    expect(r.session.status).toBe('playing');
    expect(r.events.justWon).toBe(true);
  });
  it('daily challenge is seeded per date', () => {
    const a = newSession(getModeConfig('daily', { date: '2026-12-03' }));
    const b = newSession(getModeConfig('daily', { date: '2026-12-03' }));
    const c = newSession(getModeConfig('daily', { date: '2026-12-04' }));
    expect(toMatrix(a.tiles)).toEqual(toMatrix(b.tiles));
    expect(a.config.moveLimit).toBe(dailyObjective('2026-12-03').moves);
    expect(a.rng === c.rng && JSON.stringify(toMatrix(a.tiles)) === JSON.stringify(toMatrix(c.tiles))).toBe(false);
  });
});
