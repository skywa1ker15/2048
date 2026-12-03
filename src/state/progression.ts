import { ACHIEVEMENTS } from '../data/achievements';
import { DAILY_POOL, LIFETIME, MissionDef, missionDef } from '../data/missions';
import { THEMES } from '../data/themes';
import { EFFECTS } from '../data/effects';
import type { GameSummary } from '../game/session';
import { seedFromString } from '../game/rng';
import { addDays } from './dates';
import { MissionState, Save, emptyModeStats } from './save';

export type NoteKind = 'achievement' | 'level' | 'mission' | 'reward';
export interface Note { kind: NoteKind; title: string; sub: string; coins?: number; xp?: number; icon?: string }

export interface Result { save: Save; notes: Note[] }

export const xpForLevel = (level: number) => Math.round(100 * Math.pow(level, 1.4));
export const levelUpCoins = (newLevel: number) => 25 + newLevel * 5;
export const DAILY_REWARDS = [50, 75, 100, 150, 200, 300, 500];
export const DAILY_DAY7_XP = 200;
export const NO_UNDO_MIN_SCORE = 2000;
/** Abandoned runs shorter than this only update bests/playtime — no games-played, XP, coins or missions. */
export const MIN_MOVES_FOR_QUIT_CREDIT = 20;

export function xpForMerge(value: number): number {
  return Math.max(1, Math.log2(value) - 1);
}
export function xpForNewTile(value: number): number {
  return value >= 128 ? Math.round(Math.log2(value) ** 2) : 0;
}
export function coinsForGame(g: GameSummary): number {
  let c = Math.floor(g.score / 120);
  if (g.won) c += 100;
  if (g.maxTile >= 2048) c += 150;
  else if (g.maxTile >= 1024) c += 60;
  else if (g.maxTile >= 512) c += 25;
  return c;
}

function clone(s: Save): Save {
  return structuredClone(s);
}

/** Adds XP and processes (possibly multiple) level-ups. Mutates `s`. */
function addXp(s: Save, amount: number, notes: Note[]) {
  amount = Math.max(0, Math.round(amount));
  if (!amount) return;
  s.xp += amount;
  s.totalXp += amount;
  while (s.xp >= xpForLevel(s.level)) {
    s.xp -= xpForLevel(s.level);
    s.level += 1;
    const coins = levelUpCoins(s.level);
    addCoins(s, coins);
    notes.push({ kind: 'level', title: `Level ${s.level}!`, sub: 'Level up reward', coins, icon: 'ArrowUpCircle' });
  }
}

function addCoins(s: Save, amount: number) {
  amount = Math.max(0, Math.floor(amount));
  s.coins += amount;
  s.counters.totalCoinsEarned += amount;
}

/** Unlocks any newly satisfied achievements. Mutates `s`. Loops because rewards can satisfy others (e.g. level). */
export function checkAchievements(s: Save, notes: Note[]) {
  for (let pass = 0; pass < 4; pass++) {
    let any = false;
    for (const a of ACHIEVEMENTS) {
      if (s.achievements[a.id]) continue;
      const [cur, target] = a.progress(s);
      if (cur >= target) {
        s.achievements[a.id] = Date.now();
        addCoins(s, a.coins);
        notes.push({ kind: 'achievement', title: a.name, sub: a.desc, coins: a.coins, xp: a.xp, icon: a.icon });
        addXp(s, a.xp, notes);
        any = true;
      }
    }
    if (!any) break;
  }
}

// ---------- missions ----------
export function generateDailyMissions(date: string): MissionState[] {
  let seed = seedFromString('missions-' + date);
  const picked: MissionDef[] = [];
  const types = new Set<string>();
  let guard = 0;
  while (picked.length < 3 && guard++ < 100) {
    seed = (Math.imul(seed ^ (seed >>> 13), 0x5bd1e995) + 0x9e3779b9) >>> 0;
    const m = DAILY_POOL[seed % DAILY_POOL.length];
    if (types.has(m.type)) continue;
    types.add(m.type);
    picked.push(m);
  }
  return picked.map((m) => ({ id: m.id, progress: 0, done: false }));
}

export function ensureDailyMissions(save: Save, today: string): Save {
  const lifetimeMissing = LIFETIME.some((m) => !save.missions.lifetime[m.id]);
  if (save.missions.date === today && save.missions.daily.length && !lifetimeMissing) return save;
  const s = clone(save);
  if (s.missions.date !== today || !s.missions.daily.length) {
    s.missions.date = today;
    s.missions.daily = generateDailyMissions(today);
  }
  for (const m of LIFETIME) if (!s.missions.lifetime[m.id]) s.missions.lifetime[m.id] = { id: m.id, progress: 0, done: false };
  return s;
}

type MissionEvent =
  | { type: 'merges'; count: number }
  | { type: 'tile'; value: number; moves: number }
  | { type: 'score'; score: number }
  | { type: 'combo'; combo: number }
  | { type: 'gameEnd'; summary: GameSummary };

function bumpMission(s: Save, st: MissionState, ev: MissionEvent, notes: Note[]) {
  if (st.done) return;
  const def = missionDef(st.id);
  if (!def) return;
  switch (def.type) {
    case 'merges': if (ev.type === 'merges') st.progress = Math.min(def.target, st.progress + ev.count); break;
    case 'tile': if (ev.type === 'tile') st.progress = Math.max(st.progress, Math.min(def.target, ev.value)); break;
    case 'score': if (ev.type === 'score') st.progress = Math.max(st.progress, Math.min(def.target, ev.score)); break;
    case 'combo': if (ev.type === 'combo') st.progress = Math.max(st.progress, Math.min(def.target, ev.combo)); break;
    case 'tileInMoves': if (ev.type === 'tile' && ev.value >= def.target && ev.moves <= Number(def.extra)) st.progress = def.target; break;
    case 'games': if (ev.type === 'gameEnd') st.progress = Math.min(def.target, st.progress + 1); break;
    case 'mode': if (ev.type === 'gameEnd' && ev.summary.mode === def.extra) st.progress = Math.min(def.target, st.progress + 1); break;
    case 'noUndo': if (ev.type === 'gameEnd' && ev.summary.undosUsed === 0 && ev.summary.score >= NO_UNDO_MIN_SCORE) st.progress = 1; break;
  }
  if (st.progress >= def.target) {
    st.done = true;
    addCoins(s, def.coins);
    notes.push({ kind: 'mission', title: 'Mission complete', sub: def.title, coins: def.coins, xp: def.xp, icon: 'Target' });
    addXp(s, def.xp, notes);
  }
}

function missionEvent(s: Save, ev: MissionEvent, notes: Note[]) {
  for (const st of s.missions.daily) bumpMission(s, st, ev, notes);
  for (const st of Object.values(s.missions.lifetime)) bumpMission(s, st, ev, notes);
}

// ---------- gameplay events ----------
export interface MoveInfo { merges: number[]; combo: number; newMax: number | null; moves: number; score: number; credit?: boolean }

export function onMove(save: Save, m: MoveInfo, today: string): Result & { xp: number } {
  const s = clone(ensureDailyMissions(save, today));
  const notes: Note[] = [];
  // credit === false: a move replayed after undo — only undo-proof records (new peak tile, score) count
  const credit = m.credit !== false;
  if (credit) s.counters.totalMoves += 1;
  let xp = 0;
  if (credit && m.merges.length) {
    s.counters.totalMerges += m.merges.length;
    const mult = 1 + 0.1 * Math.min(Math.max(0, m.combo - 1), 5);
    xp += m.merges.reduce((a, v) => a + xpForMerge(v), 0) * mult;
    missionEvent(s, { type: 'merges', count: m.merges.length }, notes);
  }
  if (credit && m.combo > s.counters.maxCombo) s.counters.maxCombo = m.combo;
  if (credit && m.combo) missionEvent(s, { type: 'combo', combo: m.combo }, notes);
  if (m.newMax) {
    xp += xpForNewTile(m.newMax);
    if (m.newMax > s.counters.highestTile) s.counters.highestTile = m.newMax;
    missionEvent(s, { type: 'tile', value: m.newMax, moves: m.moves }, notes);
  }
  if (m.score > s.counters.highestScore) s.counters.highestScore = m.score;
  missionEvent(s, { type: 'score', score: m.score }, notes);
  xp = Math.round(xp);
  addXp(s, xp, notes);
  checkAchievements(s, notes);
  return { save: s, notes, xp };
}

export interface GameEndResult extends Result { coins: number; xp: number; newBest: boolean; dailyCompleted: boolean }

export function onGameEnd(save: Save, g: GameSummary, today: string): GameEndResult {
  const s = clone(ensureDailyMissions(save, today));
  const notes: Note[] = [];
  if (g.quit && g.moves < MIN_MOVES_FOR_QUIT_CREDIT) {
    s.counters.playtimeSec += g.durationSec;
    s.counters.highestScore = Math.max(s.counters.highestScore, g.score);
    return { save: s, notes, coins: 0, xp: 0, newBest: false, dailyCompleted: false };
  }
  const ms = s.modeStats[g.key] ?? emptyModeStats();
  const newBest = g.score > ms.best;
  ms.played += 1;
  ms.best = Math.max(ms.best, g.score);
  ms.bestTile = Math.max(ms.bestTile, g.maxTile);
  ms.totalScore += g.score;
  if (g.won) {
    ms.wins += 1;
    if (g.mode === 'sprint' || g.mode === 'moveLimit' || g.mode === 'daily') ms.bestMoves = ms.bestMoves === null ? g.moves : Math.min(ms.bestMoves, g.moves);
  }
  s.modeStats[g.key] = ms;

  const c = s.counters;
  c.gamesPlayed += 1;
  c.totalScore += g.score;
  c.playtimeSec += g.durationSec;
  c.highestTile = Math.max(c.highestTile, g.maxTile);
  c.highestScore = Math.max(c.highestScore, g.score);
  c.undosUsed += g.undosUsed;
  if (g.won) c.wins += 1;
  if (g.undosUsed === 0) c.noUndoBestTile = Math.max(c.noUndoBestTile, g.maxTile);

  let dailyCompleted = false;
  if (g.mode === 'daily' && g.dailyDate) {
    const d = s.dailyChallenge[g.dailyDate] ?? { best: 0, completed: false, attempts: 0 };
    d.attempts += 1;
    d.best = Math.max(d.best, g.score);
    if (g.won && !d.completed) { d.completed = true; dailyCompleted = true; c.dailyChallengesCompleted += 1; }
    s.dailyChallenge[g.dailyDate] = d;
  }

  const coins = coinsForGame(g) + (dailyCompleted ? 150 : 0);
  addCoins(s, coins);
  const xp = 20 + (g.won ? 150 : 0);
  addXp(s, xp, notes);
  missionEvent(s, { type: 'gameEnd', summary: g }, notes);
  checkAchievements(s, notes);
  return { save: s, notes, coins, xp, newBest, dailyCompleted };
}

// ---------- daily login rewards ----------
export function dailyStatus(save: Save, today: string) {
  // a lastClaim in the "future" (clock moved back / timezone change) counts as already claimed
  const claimedToday = !!save.daily.lastClaim && save.daily.lastClaim >= today;
  const continuing = save.daily.lastClaim === addDays(today, -1);
  const nextStreak = claimedToday ? save.daily.streak : continuing ? save.daily.streak + 1 : 1;
  const dayIndex = (nextStreak - 1) % 7;
  return { claimedToday, nextStreak, dayIndex, reward: DAILY_REWARDS[dayIndex], currentDayIndex: claimedToday ? dayIndex : (continuing ? (save.daily.streak - 1) % 7 : -1) };
}

export function claimDaily(save: Save, today: string): Result & { coins: number; ok: boolean } {
  const st = dailyStatus(save, today);
  if (st.claimedToday) return { save, notes: [], coins: 0, ok: false };
  const s = clone(save);
  const notes: Note[] = [];
  s.daily.lastClaim = today;
  s.daily.streak = st.nextStreak;
  s.daily.bestStreak = Math.max(s.daily.bestStreak, s.daily.streak);
  s.daily.totalClaims += 1;
  addCoins(s, st.reward);
  if (st.dayIndex === 6) addXp(s, DAILY_DAY7_XP, notes);
  checkAchievements(s, notes);
  return { save: s, notes, coins: st.reward, ok: true };
}

// ---------- shop ----------
export type ShopKind = 'theme' | 'effect';
interface Lockable { price: number; requires?: { level?: number; achievement?: string } }

export function lockReason(s: Save, item: Lockable): string | null {
  if (item.requires?.level && s.level < item.requires.level) return `Reach level ${item.requires.level}`;
  if (item.requires?.achievement && !s.achievements[item.requires.achievement]) {
    const a = ACHIEVEMENTS.find((x) => x.id === item.requires!.achievement);
    return `Unlock “${a?.name ?? item.requires.achievement}”`;
  }
  return null;
}

export function purchase(save: Save, kind: ShopKind, id: string): Result & { ok: boolean; error?: string } {
  const item = kind === 'theme' ? THEMES.find((t) => t.id === id) : EFFECTS.find((e) => e.id === id);
  if (!item) return { save, notes: [], ok: false, error: 'Unknown item' };
  const owned = kind === 'theme' ? save.ownedThemes : save.ownedEffects;
  if (owned.includes(id)) return { save, notes: [], ok: false, error: 'Already owned' };
  const lock = lockReason(save, item);
  if (lock) return { save, notes: [], ok: false, error: lock };
  if (save.coins < item.price) return { save, notes: [], ok: false, error: 'Not enough coins' };
  const s = clone(save);
  s.coins -= item.price;
  (kind === 'theme' ? s.ownedThemes : s.ownedEffects).push(id);
  const notes: Note[] = [];
  checkAchievements(s, notes);
  return { save: s, notes, ok: true };
}

export function equip(save: Save, kind: ShopKind, id: string): Save {
  if (kind === 'theme') {
    if (!save.ownedThemes.includes(id)) return save;
    return { ...save, theme: id };
  }
  const e = EFFECTS.find((x) => x.id === id);
  if (!e || !save.ownedEffects.includes(id)) return save;
  return e.kind === 'tileStyle' ? { ...save, tileStyle: id } : { ...save, mergeFx: id };
}
