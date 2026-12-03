import type { Save } from '../state/save';

export interface Achievement {
  id: string;
  name: string;
  desc: string;
  icon: string;
  coins: number;
  xp: number;
  progress: (s: Save) => [number, number];
}

const tile = (target: number) => (s: Save): [number, number] => [Math.min(s.counters.highestTile, target), target];

export const ACHIEVEMENTS: Achievement[] = [
  { id: 'first_merge', name: 'First Merge', desc: 'Merge your first two tiles.', icon: 'Sparkles', coins: 20, xp: 20, progress: (s) => [Math.min(1, s.counters.totalMerges), 1] },
  { id: 'tile_128', name: 'First 128', desc: 'Create a 128 tile.', icon: 'Square', coins: 40, xp: 40, progress: tile(128) },
  { id: 'tile_512', name: 'First 512', desc: 'Create a 512 tile.', icon: 'Box', coins: 100, xp: 100, progress: tile(512) },
  { id: 'tile_1024', name: '1024 Club', desc: 'Create a 1024 tile. Unlocks Gold Rush.', icon: 'Gem', coins: 250, xp: 250, progress: tile(1024) },
  { id: 'tile_2048', name: '2048 Master', desc: 'Create the legendary 2048 tile.', icon: 'Crown', coins: 600, xp: 600, progress: tile(2048) },
  { id: 'tile_4096', name: 'Beyond 2048', desc: 'Create a 4096 tile.', icon: 'Rocket', coins: 1500, xp: 1200, progress: tile(4096) },
  { id: 'combo_5', name: 'Combo Master', desc: 'Chain a x5 merge combo.', icon: 'Flame', coins: 120, xp: 120, progress: (s) => [Math.min(5, s.counters.maxCombo), 5] },
  { id: 'combo_8', name: 'Chain Reaction', desc: 'Chain a x8 merge combo.', icon: 'Zap', coins: 300, xp: 250, progress: (s) => [Math.min(8, s.counters.maxCombo), 8] },
  { id: 'streak_7', name: 'Perfect Streak', desc: 'Claim daily rewards 7 days in a row.', icon: 'CalendarCheck', coins: 400, xp: 300, progress: (s) => [Math.min(7, s.daily.bestStreak), 7] },
  { id: 'speed_demon', name: 'Speed Demon', desc: 'Score 5,000 in Time Attack.', icon: 'Timer', coins: 250, xp: 200, progress: (s) => [Math.min(5000, s.modeStats.timeAttack?.best ?? 0), 5000] },
  { id: 'no_undo', name: 'No Undo Challenge', desc: 'Reach 1024 in a game without using undo.', icon: 'ShieldCheck', coins: 350, xp: 300, progress: (s) => [Math.min(1024, s.counters.noUndoBestTile), 1024] },
  { id: 'millionaire', name: 'Millionaire Score', desc: 'Earn 1,000,000 lifetime points.', icon: 'Trophy', coins: 2000, xp: 1500, progress: (s) => [Math.min(1e6, s.counters.totalScore), 1e6] },
  { id: 'games_10', name: 'Getting Hooked', desc: 'Play 10 games.', icon: 'Gamepad2', coins: 80, xp: 80, progress: (s) => [Math.min(10, s.counters.gamesPlayed), 10] },
  { id: 'games_100', name: 'One More Game', desc: 'Play 100 games.', icon: 'Infinity', coins: 800, xp: 600, progress: (s) => [Math.min(100, s.counters.gamesPlayed), 100] },
  { id: 'merges_1000', name: 'Merge Machine', desc: 'Make 1,000 merges.', icon: 'Layers', coins: 150, xp: 150, progress: (s) => [Math.min(1000, s.counters.totalMerges), 1000] },
  { id: 'merges_10000', name: 'Merge Legend', desc: 'Make 10,000 merges.', icon: 'Layers3', coins: 900, xp: 700, progress: (s) => [Math.min(10000, s.counters.totalMerges), 10000] },
  { id: 'daily_win', name: 'Daily Grind', desc: 'Complete a Daily Challenge.', icon: 'CalendarHeart', coins: 150, xp: 150, progress: (s) => [Math.min(1, s.counters.dailyChallengesCompleted), 1] },
  { id: 'sprinter', name: 'Sprinter', desc: 'Finish a Sprint 512 in 300 moves or fewer.', icon: 'Footprints', coins: 300, xp: 250, progress: (s) => { const b = s.modeStats['sprint-512']?.bestMoves; return [b !== null && b !== undefined && b <= 300 ? 1 : 0, 1]; } },
  { id: 'level_10', name: 'Rising Star', desc: 'Reach level 10.', icon: 'Star', coins: 300, xp: 0, progress: (s) => [Math.min(10, s.level), 10] },
  { id: 'level_25', name: 'Elite', desc: 'Reach level 25.', icon: 'Medal', coins: 1200, xp: 0, progress: (s) => [Math.min(25, s.level), 25] },
  { id: 'collector', name: 'Collector', desc: 'Own 5 themes.', icon: 'Palette', coins: 500, xp: 300, progress: (s) => [Math.min(5, s.ownedThemes.length), 5] }
];
