export type MissionType = 'merges' | 'tile' | 'score' | 'games' | 'noUndo' | 'tileInMoves' | 'combo' | 'mode';

export interface MissionDef {
  id: string;
  type: MissionType;
  title: string;
  target: number;
  /** tileInMoves: move limit; mode: mode id */
  extra?: number | string;
  coins: number;
  xp: number;
}

export const DAILY_POOL: MissionDef[] = [
  { id: 'd_merge32', type: 'merges', title: 'Merge 32 tiles', target: 32, coins: 40, xp: 40 },
  { id: 'd_merge150', type: 'merges', title: 'Merge 150 tiles', target: 150, coins: 80, xp: 80 },
  { id: 'd_tile256', type: 'tile', title: 'Reach 256', target: 256, coins: 50, xp: 50 },
  { id: 'd_tile512', type: 'tile', title: 'Reach 512', target: 512, coins: 90, xp: 90 },
  { id: 'd_tile1024', type: 'tile', title: 'Reach 1024', target: 1024, coins: 160, xp: 160 },
  { id: 'd_score5k', type: 'score', title: 'Score 5,000 in one game', target: 5000, coins: 70, xp: 70 },
  { id: 'd_score10k', type: 'score', title: 'Score 10,000 in one game', target: 10000, coins: 120, xp: 120 },
  { id: 'd_games3', type: 'games', title: 'Play 3 games', target: 3, coins: 50, xp: 50 },
  { id: 'd_noundo', type: 'noUndo', title: 'Finish a 2,000+ game without undo', target: 1, coins: 80, xp: 80 },
  { id: 'd_fast256', type: 'tileInMoves', title: 'Reach 256 within 150 moves', target: 256, extra: 150, coins: 90, xp: 90 },
  { id: 'd_combo4', type: 'combo', title: 'Chain a x4 combo', target: 4, coins: 60, xp: 60 },
  { id: 'd_time', type: 'mode', title: 'Play a Time Attack game', target: 1, extra: 'timeAttack', coins: 40, xp: 40 },
  { id: 'd_sprint', type: 'mode', title: 'Play a Sprint game', target: 1, extra: 'sprint', coins: 40, xp: 40 }
];

export const LIFETIME: MissionDef[] = [
  { id: 'l_merge500', type: 'merges', title: 'Merge 500 tiles', target: 500, coins: 150, xp: 150 },
  { id: 'l_merge5000', type: 'merges', title: 'Merge 5,000 tiles', target: 5000, coins: 600, xp: 500 },
  { id: 'l_tile512', type: 'tile', title: 'Reach 512', target: 512, coins: 120, xp: 120 },
  { id: 'l_tile1024', type: 'tile', title: 'Reach 1024', target: 1024, coins: 250, xp: 250 },
  { id: 'l_tile2048', type: 'tile', title: 'Reach 2048', target: 2048, coins: 700, xp: 600 },
  { id: 'l_score10k', type: 'score', title: 'Score 10,000 points in one game', target: 10000, coins: 200, xp: 200 },
  { id: 'l_score30k', type: 'score', title: 'Score 30,000 points in one game', target: 30000, coins: 500, xp: 400 },
  { id: 'l_noundo', type: 'noUndo', title: 'Complete a 2,000+ game without undo', target: 1, coins: 100, xp: 100 },
  { id: 'l_fast512', type: 'tileInMoves', title: 'Reach 512 within 300 moves', target: 512, extra: 300, coins: 300, xp: 250 },
  { id: 'l_games25', type: 'games', title: 'Play 25 games', target: 25, coins: 250, xp: 200 },
  { id: 'l_combo6', type: 'combo', title: 'Chain a x6 combo', target: 6, coins: 200, xp: 150 }
];

export const missionDef = (id: string) => DAILY_POOL.find((m) => m.id === id) ?? LIFETIME.find((m) => m.id === id);
