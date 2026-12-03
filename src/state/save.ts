export const SAVE_VERSION = 1;

export interface ModeStats { played: number; best: number; bestTile: number; totalScore: number; wins: number; bestMoves: number | null }

export interface MissionState { id: string; progress: number; done: boolean }

export interface Settings {
  master: number;
  sfxVolume: number;
  musicVolume: number;
  sfxOn: boolean;
  musicOn: boolean;
  muted: boolean;
  particles: number; // 0 off .. 3 high
  shake: boolean;
  bgFx: number; // 0 off .. 2 full
  reducedMotion: 'auto' | 'on' | 'off';
  haptics: boolean;
  glow: number; // 0..1.5
}

export interface Save {
  version: number;
  coins: number;
  level: number;
  xp: number; // progress inside current level
  totalXp: number;
  theme: string;
  ownedThemes: string[];
  ownedEffects: string[];
  tileStyle: string;
  mergeFx: string;
  achievements: Record<string, number>;
  counters: {
    gamesPlayed: number;
    totalMerges: number;
    totalMoves: number;
    totalScore: number;
    playtimeSec: number;
    highestTile: number;
    highestScore: number;
    wins: number;
    maxCombo: number;
    noUndoBestTile: number;
    totalCoinsEarned: number;
    dailyChallengesCompleted: number;
    undosUsed: number;
  };
  modeStats: Record<string, ModeStats>;
  daily: { lastClaim: string | null; streak: number; bestStreak: number; totalClaims: number };
  missions: { date: string; daily: MissionState[]; lifetime: Record<string, MissionState> };
  dailyChallenge: Record<string, { best: number; completed: boolean; attempts: number }>;
  settings: Settings;
  createdAt: number;
}

export const defaultSettings = (): Settings => ({
  master: 0.8, sfxVolume: 0.9, musicVolume: 0.45, sfxOn: true, musicOn: true, muted: false,
  particles: 2, shake: true, bgFx: 2, reducedMotion: 'auto', haptics: true, glow: 1
});

export const emptyModeStats = (): ModeStats => ({ played: 0, best: 0, bestTile: 0, totalScore: 0, wins: 0, bestMoves: null });

export function defaultSave(): Save {
  return {
    version: SAVE_VERSION, coins: 100, level: 1, xp: 0, totalXp: 0,
    theme: 'midnight', ownedThemes: ['midnight'], ownedEffects: ['solid', 'burst', 'glow'], tileStyle: 'solid', mergeFx: 'burst',
    achievements: {},
    counters: { gamesPlayed: 0, totalMerges: 0, totalMoves: 0, totalScore: 0, playtimeSec: 0, highestTile: 0, highestScore: 0, wins: 0, maxCombo: 0, noUndoBestTile: 0, totalCoinsEarned: 0, dailyChallengesCompleted: 0, undosUsed: 0 },
    modeStats: {},
    daily: { lastClaim: null, streak: 0, bestStreak: 0, totalClaims: 0 },
    missions: { date: '', daily: [], lifetime: {} },
    dailyChallenge: {},
    settings: defaultSettings(),
    createdAt: Date.now()
  };
}

const num = (v: unknown, d: number, min = 0, max = Number.MAX_SAFE_INTEGER) =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : d;
const bool = (v: unknown, d: boolean) => (typeof v === 'boolean' ? v : d);
const str = (v: unknown, d: string) => (typeof v === 'string' ? v : d);
const strArr = (v: unknown, d: string[]) => (Array.isArray(v) ? v.filter((x) => typeof x === 'string') : d);
const obj = (v: unknown): Record<string, any> => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, any>) : {});

/** Validates and upgrades any stored data into a well-formed Save. Never throws. */
export function sanitize(raw: unknown): Save {
  const d = defaultSave();
  const r = obj(raw);
  // future migrations: if (r.version === 1) {...}
  const c = obj(r.counters);
  const counters = { ...d.counters };
  (Object.keys(counters) as Array<keyof Save['counters']>).forEach((k) => { counters[k] = num(c[k], d.counters[k]); });
  const s = obj(r.settings);
  const ds = d.settings;
  const settings: Settings = {
    master: num(s.master, ds.master, 0, 1), sfxVolume: num(s.sfxVolume, ds.sfxVolume, 0, 1), musicVolume: num(s.musicVolume, ds.musicVolume, 0, 1),
    sfxOn: bool(s.sfxOn, ds.sfxOn), musicOn: bool(s.musicOn, ds.musicOn), muted: bool(s.muted, ds.muted),
    particles: Math.round(num(s.particles, ds.particles, 0, 3)), shake: bool(s.shake, ds.shake), bgFx: Math.round(num(s.bgFx, ds.bgFx, 0, 2)),
    reducedMotion: ['auto', 'on', 'off'].includes(s.reducedMotion) ? s.reducedMotion : ds.reducedMotion,
    haptics: bool(s.haptics, ds.haptics), glow: num(s.glow, ds.glow, 0, 1.5)
  };
  const modeStats: Record<string, ModeStats> = {};
  for (const [k, v] of Object.entries(obj(r.modeStats))) {
    const m = obj(v);
    modeStats[k] = { played: num(m.played, 0), best: num(m.best, 0), bestTile: num(m.bestTile, 0), totalScore: num(m.totalScore, 0), wins: num(m.wins, 0), bestMoves: typeof m.bestMoves === 'number' ? m.bestMoves : null };
  }
  const ach: Record<string, number> = {};
  for (const [k, v] of Object.entries(obj(r.achievements))) if (typeof v === 'number') ach[k] = v;
  const dl = obj(r.daily);
  const ms = obj(r.missions);
  const mState = (v: unknown): MissionState | null => { const m = obj(v); return typeof m.id === 'string' ? { id: m.id, progress: num(m.progress, 0), done: bool(m.done, false) } : null; };
  const lifetime: Record<string, MissionState> = {};
  for (const [k, v] of Object.entries(obj(ms.lifetime))) { const m = mState(v); if (m) lifetime[k] = m; }
  const dc: Save['dailyChallenge'] = {};
  for (const [k, v] of Object.entries(obj(r.dailyChallenge))) { const m = obj(v); dc[k] = { best: num(m.best, 0), completed: bool(m.completed, false), attempts: num(m.attempts, 0) }; }
  const ownedThemes = Array.from(new Set(['midnight', ...strArr(r.ownedThemes, [])]));
  const ownedEffects = Array.from(new Set([...d.ownedEffects, ...strArr(r.ownedEffects, [])]));
  const theme = str(r.theme, d.theme);
  const tileStyle = str(r.tileStyle, d.tileStyle);
  const mergeFx = str(r.mergeFx, d.mergeFx);
  return {
    version: SAVE_VERSION,
    coins: Math.floor(num(r.coins, d.coins)),
    level: Math.floor(num(r.level, 1, 1, 999)),
    xp: num(r.xp, 0), totalXp: num(r.totalXp, 0),
    theme: ownedThemes.includes(theme) ? theme : 'midnight', ownedThemes,
    ownedEffects, tileStyle: ownedEffects.includes(tileStyle) ? tileStyle : 'solid', mergeFx: ownedEffects.includes(mergeFx) ? mergeFx : 'burst',
    achievements: ach, counters, modeStats,
    daily: { lastClaim: typeof dl.lastClaim === 'string' ? dl.lastClaim : null, streak: num(dl.streak, 0), bestStreak: num(dl.bestStreak, 0), totalClaims: num(dl.totalClaims, 0) },
    missions: { date: str(ms.date, ''), daily: Array.isArray(ms.daily) ? (ms.daily.map(mState).filter(Boolean) as MissionState[]) : [], lifetime },
    dailyChallenge: dc, settings, createdAt: num(r.createdAt, Date.now())
  };
}
