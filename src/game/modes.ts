import { seedFromString } from './rng';

export type ModeId = 'classic' | 'timeAttack' | 'moveLimit' | 'endless' | 'daily' | 'sprint';

export interface ModeConfig {
  id: ModeId;
  /** statistics key — sprint variants get their own key */
  key: string;
  name: string;
  allowUndo: boolean;
  timeLimit?: number;
  moveLimit?: number;
  target?: number;
  scoreTarget?: number;
  seed?: number;
  dailyDate?: string;
  objective: string;
}

export interface ModeInfo { id: ModeId; name: string; tagline: string; desc: string; color: string }

export const MODES: ModeInfo[] = [
  { id: 'classic', name: 'Classic', tagline: 'The original', desc: 'Reach 2048. Keep going if you dare.', color: '#a78bfa' },
  { id: 'timeAttack', name: 'Time Attack', tagline: '3:00 on the clock', desc: 'Score as much as you can before time runs out.', color: '#f472b6' },
  { id: 'moveLimit', name: 'Move Limit', tagline: '256 in 160 moves', desc: 'Every swipe counts. Reach the target before you run out.', color: '#fbbf24' },
  { id: 'endless', name: 'Endless', tagline: 'No finish line', desc: 'Chase 4096, 8192 and beyond. Pure flow.', color: '#34d399' },
  { id: 'daily', name: 'Daily Challenge', tagline: 'New puzzle daily', desc: 'Same seed for everyone, a fresh objective every day.', color: '#22d3ee' },
  { id: 'sprint', name: 'Sprint', tagline: 'Fewest moves wins', desc: 'Reach 512 or 1024 in as few moves as possible.', color: '#fb923c' }
];

export const TIME_ATTACK_SECONDS = 180;
export const MOVE_LIMIT = { target: 256, moves: 160 };

type DailyObjective = { kind: 'tile' | 'score'; target: number; moves: number };
const DAILY_POOL: DailyObjective[] = [
  { kind: 'tile', target: 256, moves: 160 },
  { kind: 'tile', target: 512, moves: 330 },
  { kind: 'score', target: 4000, moves: 260 },
  { kind: 'score', target: 2500, moves: 180 },
  { kind: 'tile', target: 128, moves: 80 },
  { kind: 'score', target: 6000, moves: 350 }
];

export function dailyObjective(date: string): DailyObjective {
  return DAILY_POOL[seedFromString('obj-' + date) % DAILY_POOL.length];
}

export function getModeConfig(id: ModeId, opts: { sprintTarget?: 512 | 1024; date?: string } = {}): ModeConfig {
  const name = MODES.find((m) => m.id === id)!.name;
  switch (id) {
    case 'classic':
      return { id, key: id, name, allowUndo: true, objective: 'Reach the 2048 tile' };
    case 'endless':
      return { id, key: id, name, allowUndo: true, objective: 'Go as high as you can' };
    case 'timeAttack':
      return { id, key: id, name, allowUndo: false, timeLimit: TIME_ATTACK_SECONDS, objective: 'Highest score in 3 minutes' };
    case 'moveLimit':
      return { id, key: id, name, allowUndo: false, target: MOVE_LIMIT.target, moveLimit: MOVE_LIMIT.moves, objective: `Reach ${MOVE_LIMIT.target} within ${MOVE_LIMIT.moves} moves` };
    case 'sprint': {
      const target = opts.sprintTarget ?? 512;
      return { id, key: `sprint-${target}`, name: `${name} ${target}`, allowUndo: false, target, objective: `Reach ${target} in as few moves as possible` };
    }
    case 'daily': {
      const date = opts.date!;
      const o = dailyObjective(date);
      return {
        id, key: id, name, allowUndo: false, dailyDate: date, seed: seedFromString('daily-' + date),
        moveLimit: o.moves,
        ...(o.kind === 'tile' ? { target: o.target } : { scoreTarget: o.target }),
        objective: o.kind === 'tile' ? `Reach ${o.target} within ${o.moves} moves` : `Score ${o.target.toLocaleString()} within ${o.moves} moves`
      };
    }
  }
}
