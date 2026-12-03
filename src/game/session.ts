import { Dir, Tile, canMove, maxTile, move, spawn } from './engine';
import { ModeConfig } from './modes';
import { randomSeed } from './rng';

export type Status = 'playing' | 'won' | 'over';
export type EndReason = 'noMoves' | 'time' | 'moves' | 'objective' | 'quit';

interface Snapshot { tiles: Tile[]; score: number; moves: number; rng: number; nextId: number; combo: number; maxTile: number; merges: number }

export interface Session {
  uid: string;
  config: ModeConfig;
  tiles: Tile[];
  ghosts: Tile[];
  score: number;
  moves: number;
  merges: number;
  rng: number;
  nextId: number;
  combo: number;
  maxCombo: number;
  maxTile: number;
  history: Snapshot[];
  undosUsed: number;
  status: Status;
  reached2048: boolean;
  keepPlaying: boolean;
  timeLeft: number | null;
  elapsed: number;
  endReason?: EndReason;
  startBest: number;
  /** incremented every move — used as an animation key */
  turn: number;
}

export interface MoveEvents {
  moved: boolean;
  gained: number;
  bonus: number;
  merges: number[];
  mergedTiles: Tile[];
  combo: number;
  /** set when the max tile on the board increased this move */
  newMax: number | null;
  justWon: boolean;
  justEnded: boolean;
}

export const MAX_UNDO = 20;
export const COMBO_CAP = 6;

/** Combo bonus: +10% of the move's base score per consecutive merging move, capped at +50%. */
export function comboBonus(base: number, combo: number): number {
  if (combo < 2 || base <= 0) return 0;
  return Math.floor(base * 0.1 * (Math.min(combo, COMBO_CAP) - 1));
}

export function newSession(config: ModeConfig, startBest = 0): Session {
  let rng = config.seed ?? randomSeed();
  let tiles: Tile[] = [];
  let nextId = 1;
  for (let i = 0; i < 2; i++) {
    const s = spawn(tiles, rng, nextId);
    tiles = s.tiles; rng = s.rng; nextId = s.nextId;
  }
  return {
    uid: Math.random().toString(36).slice(2) + Date.now().toString(36),
    config, tiles, ghosts: [], score: 0, moves: 0, merges: 0, rng, nextId, combo: 0, maxCombo: 0,
    maxTile: maxTile(tiles), history: [], undosUsed: 0, status: 'playing', reached2048: false, keepPlaying: false,
    timeLeft: config.timeLimit ?? null, elapsed: 0, startBest, turn: 0
  };
}

const NO_EVENTS: MoveEvents = { moved: false, gained: 0, bonus: 0, merges: [], mergedTiles: [], combo: 0, newMax: null, justWon: false, justEnded: false };

export function applyMove(s: Session, dir: Dir): { session: Session; events: MoveEvents } {
  if (s.status !== 'playing') return { session: s, events: { ...NO_EVENTS, combo: s.combo } };
  const out = move(s.tiles, dir, s.nextId);
  if (!out.moved) return { session: s, events: { ...NO_EVENTS, combo: s.combo } };

  const sp = spawn(out.tiles, s.rng, out.nextId);
  const combo = out.merges.length > 0 ? s.combo + 1 : 0;
  const bonus = comboBonus(out.gained, combo);
  const newMaxTile = Math.max(s.maxTile, maxTile(sp.tiles));
  const snap: Snapshot = { tiles: s.tiles.map(({ id, value, row, col }) => ({ id, value, row, col })), score: s.score, moves: s.moves, rng: s.rng, nextId: s.nextId, combo: s.combo, maxTile: s.maxTile, merges: s.merges };

  const next: Session = {
    ...s,
    tiles: sp.tiles,
    ghosts: out.ghosts,
    score: s.score + out.gained + bonus,
    moves: s.moves + 1,
    merges: s.merges + out.merges.length,
    rng: sp.rng,
    nextId: sp.nextId,
    combo,
    maxCombo: Math.max(s.maxCombo, combo),
    maxTile: newMaxTile,
    history: s.config.allowUndo ? [...s.history, snap].slice(-MAX_UNDO) : [],
    turn: s.turn + 1
  };

  const c = s.config;
  let justWon = false;
  if (c.id === 'classic' || c.id === 'endless') {
    if (!next.reached2048 && newMaxTile >= 2048) {
      next.reached2048 = true;
      justWon = true;
      if (c.id === 'classic' && !next.keepPlaying) next.status = 'won';
    }
  } else if ((c.target && newMaxTile >= c.target) || (c.scoreTarget && next.score >= c.scoreTarget)) {
    next.status = 'won';
    next.endReason = 'objective';
    justWon = true;
  }

  if (next.status === 'playing') {
    if (!canMove(next.tiles)) { next.status = 'over'; next.endReason = 'noMoves'; }
    else if (c.moveLimit && next.moves >= c.moveLimit) { next.status = 'over'; next.endReason = 'moves'; }
  }

  return {
    session: next,
    events: {
      moved: true, gained: out.gained, bonus, merges: out.merges, mergedTiles: out.mergedTiles, combo,
      newMax: newMaxTile > s.maxTile ? newMaxTile : null, justWon,
      justEnded: isFinished(next)
    }
  };
}

/** A session is finished when no further play is possible / it should be recorded. */
export function isFinished(s: Session): boolean {
  if (s.status === 'over') return true;
  return s.status === 'won' && s.config.id !== 'classic';
}

export function keepPlaying(s: Session): Session {
  if (s.status !== 'won' || s.config.id !== 'classic') return s;
  const next: Session = { ...s, status: 'playing', keepPlaying: true };
  if (!canMove(next.tiles)) { next.status = 'over'; next.endReason = 'noMoves'; }
  return next;
}

export function undo(s: Session): Session {
  if (!s.config.allowUndo || s.history.length === 0 || s.status === 'over') return s;
  const prev = s.history[s.history.length - 1];
  return {
    ...s, ...prev, ghosts: [], history: s.history.slice(0, -1), undosUsed: s.undosUsed + 1,
    status: 'playing', turn: s.turn + 1,
    tiles: prev.tiles.map((t) => ({ ...t }))
  };
}

export function tick(s: Session, dt: number): Session {
  if (s.status !== 'playing') return s;
  const next = { ...s, elapsed: s.elapsed + dt };
  if (next.timeLeft !== null) {
    next.timeLeft = Math.max(0, next.timeLeft - dt);
    if (next.timeLeft <= 0) { next.status = 'over'; next.endReason = 'time'; }
  }
  return next;
}

export interface GameSummary {
  mode: ModeConfig['id'];
  key: string;
  score: number;
  maxTile: number;
  moves: number;
  merges: number;
  undosUsed: number;
  maxCombo: number;
  won: boolean;
  durationSec: number;
  dailyDate?: string;
}

export function summarize(s: Session): GameSummary {
  const won = s.config.id === 'classic' || s.config.id === 'endless' ? s.reached2048 : s.endReason === 'objective';
  return {
    mode: s.config.id, key: s.config.key, score: s.score, maxTile: s.maxTile, moves: s.moves, merges: s.merges,
    undosUsed: s.undosUsed, maxCombo: s.maxCombo, won, durationSec: Math.round(s.elapsed), dailyDate: s.config.dailyDate
  };
}
