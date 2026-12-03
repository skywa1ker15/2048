import { describe, expect, it } from 'vitest';
import { defaultSave, sanitize } from './save';
import { claimDaily, dailyStatus, ensureDailyMissions, equip, generateDailyMissions, onGameEnd, onMove, purchase, xpForLevel, coinsForGame, DAILY_REWARDS, MIN_MOVES_FOR_QUIT_CREDIT } from './progression';
import { addDays } from './dates';
import type { GameSummary } from '../game/session';

const T = '2026-12-03';
const game = (p: Partial<GameSummary> = {}): GameSummary => ({ mode: 'classic', key: 'classic', score: 3000, maxTile: 256, moves: 200, merges: 150, undosUsed: 0, maxCombo: 3, won: false, durationSec: 120, ...p });

describe('xp & levels', () => {
  it('awards xp for merges and levels up with coin reward, carrying overflow', () => {
    const s = { ...defaultSave(), xp: xpForLevel(1) - 1, achievements: { first_merge: 1 } };
    const r = onMove(s, { merges: [8], combo: 1, newMax: null, moves: 1, score: 8 }, T);
    expect(r.xp).toBe(2);
    expect(r.save.level).toBe(2);
    expect(r.save.xp).toBe(1);
    expect(r.save.coins).toBe(s.coins + 35);
    expect(r.notes.some((n) => n.kind === 'level')).toBe(true);
  });
  it('combo multiplies merge xp and new tiles give bonus xp', () => {
    const r = onMove(defaultSave(), { merges: [1024], combo: 6, newMax: 1024, moves: 300, score: 9000 }, T);
    expect(r.xp).toBe(Math.round(9 * 1.5 + 100));
  });
  it('does not mutate the input save', () => {
    const s = defaultSave();
    const json = JSON.stringify(s);
    onMove(s, { merges: [4, 4], combo: 2, newMax: 128, moves: 5, score: 50 }, T);
    onGameEnd(s, game(), T);
    expect(JSON.stringify(s)).toBe(json);
  });
});

describe('achievements', () => {
  it('unlocks once and pays once', () => {
    const r1 = onMove(defaultSave(), { merges: [4], combo: 1, newMax: null, moves: 1, score: 4 }, T);
    expect(r1.save.achievements.first_merge).toBeTruthy();
    const coins = r1.save.coins;
    const r2 = onMove(r1.save, { merges: [4], combo: 1, newMax: null, moves: 2, score: 8 }, T);
    expect(r2.notes.filter((n) => n.kind === 'achievement')).toHaveLength(0);
    expect(r2.save.coins).toBe(coins);
  });
  it('tile achievements cascade', () => {
    const r = onMove(defaultSave(), { merges: [1024], combo: 1, newMax: 1024, moves: 400, score: 10000 }, T);
    ['tile_128', 'tile_512', 'tile_1024'].forEach((id) => expect(r.save.achievements[id]).toBeTruthy());
    expect(r.save.achievements.tile_2048).toBeUndefined();
  });
});

describe('missions', () => {
  it('generates 3 distinct-type daily missions deterministically', () => {
    const a = generateDailyMissions(T);
    expect(a).toHaveLength(3);
    expect(generateDailyMissions(T)).toEqual(a);
    expect(new Set(a.map((m) => m.id)).size).toBe(3);
  });
  it('resets daily missions on a new day but keeps lifetime progress', () => {
    let s = ensureDailyMissions(defaultSave(), T);
    s = onMove(s, { merges: Array(10).fill(4), combo: 1, newMax: null, moves: 1, score: 40 }, T).save;
    expect(s.missions.lifetime.l_merge500.progress).toBe(10);
    const s2 = ensureDailyMissions(s, addDays(T, 1));
    expect(s2.missions.date).toBe(addDays(T, 1));
    expect(s2.missions.daily.every((m) => m.progress === 0)).toBe(true);
    expect(s2.missions.lifetime.l_merge500.progress).toBe(10);
  });
  it('completes merge mission exactly once and awards coins', () => {
    let s = ensureDailyMissions(defaultSave(), T);
    s.missions.daily = [{ id: 'd_merge32', progress: 30, done: false }];
    const before = s.coins;
    s = onMove(s, { merges: [4, 4, 4], combo: 1, newMax: null, moves: 1, score: 24 }, T).save;
    expect(s.missions.daily[0]).toEqual({ id: 'd_merge32', progress: 32, done: true });
    expect(s.coins).toBeGreaterThanOrEqual(before + 40);
    const c = s.coins;
    s = onMove(s, { merges: [4], combo: 0, newMax: null, moves: 2, score: 28 }, T).save;
    expect(s.coins).toBe(c);
  });
  it('tile-in-moves mission respects the move limit', () => {
    let s = ensureDailyMissions(defaultSave(), T);
    s.missions.daily = [{ id: 'd_fast256', progress: 0, done: false }];
    s = onMove(s, { merges: [256], combo: 1, newMax: 256, moves: 151, score: 2000 }, T).save;
    expect(s.missions.daily[0].done).toBe(false);
    s = onMove(s, { merges: [256], combo: 1, newMax: 256, moves: 150, score: 2000 }, T).save;
    expect(s.missions.daily[0].done).toBe(true);
  });
  it('no-undo mission requires zero undos', () => {
    let s = ensureDailyMissions(defaultSave(), T);
    s.missions.daily = [{ id: 'd_noundo', progress: 0, done: false }];
    s = onGameEnd(s, game({ undosUsed: 1 }), T).save;
    expect(s.missions.daily[0].done).toBe(false);
    s = onGameEnd(s, game({ undosUsed: 0 }), T).save;
    expect(s.missions.daily[0].done).toBe(true);
  });
});

describe('game end', () => {
  it('updates per-mode stats, coins and best moves', () => {
    const r = onGameEnd(defaultSave(), game({ mode: 'sprint', key: 'sprint-512', won: true, moves: 280, maxTile: 512, score: 5000 }), T);
    const ms = r.save.modeStats['sprint-512'];
    expect(ms).toMatchObject({ played: 1, best: 5000, wins: 1, bestMoves: 280, bestTile: 512 });
    expect(r.coins).toBe(coinsForGame(game({ won: true, maxTile: 512, score: 5000 })));
    expect(r.newBest).toBe(true);
    const r2 = onGameEnd(r.save, game({ mode: 'sprint', key: 'sprint-512', won: true, moves: 300, maxTile: 512, score: 4000 }), T);
    expect(r2.save.modeStats['sprint-512'].bestMoves).toBe(280);
    expect(r2.newBest).toBe(false);
    expect(r2.save.achievements.sprinter).toBeTruthy();
  });
  it('daily challenge completion pays bonus once', () => {
    const g = game({ mode: 'daily', key: 'daily', won: true, dailyDate: T });
    const r = onGameEnd(defaultSave(), g, T);
    expect(r.dailyCompleted).toBe(true);
    const r2 = onGameEnd(r.save, g, T);
    expect(r2.dailyCompleted).toBe(false);
    expect(r2.save.counters.dailyChallengesCompleted).toBe(1);
    expect(r2.save.dailyChallenge[T].attempts).toBe(2);
  });
});

describe('exploit guards', () => {
  it('short quit runs earn nothing and do not count as played', () => {
    const r = onGameEnd(defaultSave(), game({ quit: true, moves: MIN_MOVES_FOR_QUIT_CREDIT - 1, score: 300 }), T);
    expect(r.xp).toBe(0);
    expect(r.coins).toBe(0);
    expect(r.save.counters.gamesPlayed).toBe(0);
    expect(r.save.coins).toBe(defaultSave().coins);
    const r2 = onGameEnd(defaultSave(), game({ quit: true, moves: MIN_MOVES_FOR_QUIT_CREDIT, score: 300 }), T);
    expect(r2.save.counters.gamesPlayed).toBe(1);
  });
  it('replayed (uncredited) moves add no XP, merges or moves', () => {
    const base = { ...defaultSave(), achievements: { first_merge: 1 } };
    const r = onMove(base, { merges: [64, 64], combo: 3, newMax: null, moves: 5, score: 100, credit: false }, T);
    expect(r.xp).toBe(0);
    expect(r.save.counters.totalMerges).toBe(0);
    expect(r.save.counters.totalMoves).toBe(0);
  });
  it('a claim dated in the future (clock moved back) blocks re-claiming', () => {
    const a = claimDaily(defaultSave(), addDays(T, 3));
    expect(dailyStatus(a.save, T).claimedToday).toBe(true);
  });
});

describe('daily rewards', () => {
  it('claims once per day, grows streak on consecutive days, resets after a gap', () => {
    let s = defaultSave();
    const a = claimDaily(s, T);
    expect(a.ok).toBe(true);
    expect(a.coins).toBe(DAILY_REWARDS[0]);
    expect(claimDaily(a.save, T).ok).toBe(false);
    s = a.save;
    for (let i = 1; i < 7; i++) {
      const r = claimDaily(s, addDays(T, i));
      expect(r.coins).toBe(DAILY_REWARDS[i]);
      s = r.save;
    }
    expect(s.daily.streak).toBe(7);
    expect(s.achievements.streak_7).toBeTruthy();
    expect(claimDaily(s, addDays(T, 7)).coins).toBe(DAILY_REWARDS[0]); // cycle repeats
    const gap = claimDaily(s, addDays(T, 9));
    expect(gap.save.daily.streak).toBe(1);
    expect(dailyStatus(gap.save, addDays(T, 9)).claimedToday).toBe(true);
  });
});

describe('shop', () => {
  it('buys with enough coins, rejects duplicates, locks and insufficient funds', () => {
    let s = { ...defaultSave(), coins: 600 };
    expect(purchase(s, 'theme', 'arctic').error).toBe('Not enough coins');
    const r = purchase(s, 'theme', 'cyberpunk');
    expect(r.ok).toBe(true);
    expect(r.save.coins).toBe(100);
    expect(purchase(r.save, 'theme', 'cyberpunk').error).toBe('Already owned');
    expect(purchase({ ...s, coins: 99999 }, 'theme', 'galaxy').error).toMatch(/level 5/);
    expect(purchase({ ...s, coins: 99999 }, 'theme', 'goldrush').error).toMatch(/1024 Club/);
    s = equip(r.save, 'theme', 'cyberpunk');
    expect(s.theme).toBe('cyberpunk');
    expect(equip(s, 'theme', 'arctic').theme).toBe('cyberpunk');
  });
  it('equips effects into the right slot', () => {
    let s = { ...defaultSave(), coins: 5000 };
    s = purchase(s, 'effect', 'lightning').save;
    s = purchase(s, 'effect', 'glass').save;
    s = equip(equip(s, 'effect', 'lightning'), 'effect', 'glass');
    expect(s.mergeFx).toBe('lightning');
    expect(s.tileStyle).toBe('glass');
  });
});

describe('save sanitizing', () => {
  it('repairs corrupted / hostile data', () => {
    const s = sanitize({ coins: 'lots', level: -5, theme: 'holo', ownedThemes: ['cyberpunk', 7], counters: { totalMerges: NaN, gamesPlayed: 4 }, settings: { master: 7, particles: 9, reducedMotion: 'x' } });
    expect(s.coins).toBe(100);
    expect(s.level).toBe(1);
    expect(s.theme).toBe('midnight');
    expect(s.ownedThemes).toEqual(['midnight', 'cyberpunk']);
    expect(s.counters.totalMerges).toBe(0);
    expect(s.counters.gamesPlayed).toBe(4);
    expect(s.settings.master).toBe(1);
    expect(s.settings.particles).toBe(3);
    expect(s.settings.reducedMotion).toBe('auto');
    expect(sanitize(null)).toMatchObject({ coins: 100, level: 1 });
  });
  it('round-trips a real save', () => {
    const r = onGameEnd(onMove(defaultSave(), { merges: [4], combo: 1, newMax: 128, moves: 1, score: 4 }, T).save, game(), T);
    expect(sanitize(JSON.parse(JSON.stringify(r.save)))).toEqual(r.save);
  });
});
