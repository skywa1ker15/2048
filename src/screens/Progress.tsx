import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Coins, Gift, Sparkles, Lock, Clock, Flame } from 'lucide-react';
import { TopBar, Btn, Progress, fmt, fmtTime } from '../components/ui';
import { iconFor } from '../components/icons';
import { ACHIEVEMENTS } from '../data/achievements';
import { LIFETIME, missionDef } from '../data/missions';
import { store, useSave, notify } from '../state/store';
import { DAILY_REWARDS, DAILY_DAY7_XP, claimDaily, dailyStatus, ensureDailyMissions } from '../state/progression';
import { msUntilTomorrow } from '../state/dates';
import { useToday } from '../components/hooks';
import { fx } from '../fx/particles';
import { sound } from '../audio/sound';
import { themeById } from '../data/themes';

export function Achievements({ onBack }: { onBack: () => void }) {
  const save = useSave();
  const unlocked = ACHIEVEMENTS.filter((a) => save.achievements[a.id]).length;
  const ratio = (a: typeof ACHIEVEMENTS[number]) => { const [v, max] = a.progress(save); return max > 0 ? v / max : 0; };
  const sorted = [...ACHIEVEMENTS].sort((a, b) => (Number(!!save.achievements[b.id]) - Number(!!save.achievements[a.id])) || (ratio(b) - ratio(a)));
  return (
    <div className="screen">
      <TopBar title="Achievements" onBack={onBack} />
      <div className="summary-strip"><b>{unlocked}</b> / {ACHIEVEMENTS.length} unlocked<Progress value={unlocked} max={ACHIEVEMENTS.length} /></div>
      <div className="list">
        {sorted.map((a, i) => {
          const done = !!save.achievements[a.id];
          const [cur, max] = a.progress(save);
          const Icon = iconFor(a.icon);
          return (
            <motion.div key={a.id} className={`list-item ach ${done ? 'done' : ''}`} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i * 0.02, 0.3) }}>
              <div className="ach-icon">{done ? <Icon size={24} /> : <Lock size={20} />}</div>
              <div className="list-body">
                <div className="list-title">{a.name}</div>
                <div className="list-sub">{a.desc}</div>
                {!done && <div className="row gap-s progress-row"><Progress value={cur} max={max} /><span className="small">{fmt(cur)}/{fmt(max)}</span></div>}
                {done && <div className="small ok">Unlocked {new Date(save.achievements[a.id]).toLocaleDateString()}</div>}
              </div>
              <div className="rewards-col"><span><Coins size={13} /> {a.coins}</span>{a.xp ? <span><Sparkles size={13} /> {a.xp}</span> : null}</div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

export function DailyRewards({ onBack }: { onBack: () => void }) {
  const save = useSave();
  const today = useToday();
  const st = dailyStatus(save, today);
  const [justClaimed, setJustClaimed] = useState<number | null>(null);
  const [left, setLeft] = useState(msUntilTomorrow());
  useEffect(() => { const id = setInterval(() => setLeft(msUntilTomorrow()), 1000); return () => clearInterval(id); }, []);

  const claim = (e: React.MouseEvent) => {
    const r = claimDaily(store.get(), today);
    if (!r.ok) return;
    store.set(r.save);
    notify(r.notes);
    setJustClaimed(r.coins);
    sound.coin(); setTimeout(() => sound.coin(), 120);
    const s = store.get();
    fx.additive = !themeById(s.theme).light;
    if (s.settings.particles) fx.coins(e.clientX, e.clientY, 26);
    fx.confetti(['#facc15', '#fde68a', '#f472b6', '#ffffff'], s.settings.particles ? 70 : 0);
  };

  return (
    <div className="screen">
      <TopBar title="Daily Rewards" onBack={onBack} />
      <div className="panel center">
        <div className="streak"><Flame size={20} /> {save.daily.streak} day streak <span className="small">· best {save.daily.bestStreak}</span></div>
        <div className="daily-grid">
          {DAILY_REWARDS.map((c, i) => {
            const claimed = st.claimedToday ? i <= st.dayIndex : i < st.dayIndex;
            const isToday = i === st.dayIndex;
            return (
              <motion.div key={i} className={`daily-day ${claimed ? 'claimed' : ''} ${isToday && !st.claimedToday ? 'today' : ''} ${i === 6 ? 'big' : ''}`} initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: i * 0.05 }}>
                <div className="daily-label">Day {i + 1}</div>
                {i === 6 ? <Gift size={28} /> : <Coins size={24} />}
                <div className="daily-amount">{c}</div>
                {i === 6 && <div className="small">+{DAILY_DAY7_XP} XP</div>}
                {claimed && <div className="daily-check"><Check size={16} /></div>}
              </motion.div>
            );
          })}
        </div>
        {st.claimedToday ? (
          <div className="col center gap">
            {justClaimed !== null && <motion.div className="claimed-big" initial={{ scale: 0 }} animate={{ scale: [0, 1.3, 1] }}><Coins size={28} /> +{justClaimed}</motion.div>}
            <div className="muted"><Clock size={14} /> Next reward in {fmtTime(left / 1000)}</div>
          </div>
        ) : (
          <Btn big variant="gold" className="glow-pulse" onClick={claim}><Gift size={20} /> Claim {st.reward} coins</Btn>
        )}
        <p className="muted small">Claim every day to grow your streak. Miss a day and it resets to Day 1.</p>
      </div>
    </div>
  );
}

export function Missions({ onBack }: { onBack: () => void }) {
  const save = useSave();
  const today = useToday();
  useEffect(() => { const s = ensureDailyMissions(store.get(), today); if (s !== store.get()) store.set(s); }, [today]);
  const [left, setLeft] = useState(msUntilTomorrow());
  useEffect(() => { const id = setInterval(() => setLeft(msUntilTomorrow()), 1000); return () => clearInterval(id); }, []);
  const daily = save.missions.date === today ? save.missions.daily : [];

  const row = (id: string, progress: number, done: boolean, i: number) => {
    const d = missionDef(id);
    if (!d) return null;
    const isTile = d.type === 'tile';
    return (
      <motion.div key={id} className={`list-item mission ${done ? 'done' : ''}`} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.04 }}>
        <div className="ach-icon">{done ? <Check size={22} /> : <TargetIcon />}</div>
        <div className="list-body">
          <div className="list-title">{d.title}</div>
          <div className="row gap-s progress-row">
            <Progress value={isTile ? (progress ? Math.log2(progress) : 0) : progress} max={isTile ? Math.log2(d.target) : d.target} />
            <span className="small">{done ? 'Complete' : isTile ? `${progress || 0}/${d.target}` : `${fmt(progress)}/${fmt(d.target)}`}</span>
          </div>
        </div>
        <div className="rewards-col"><span><Coins size={13} /> {d.coins}</span><span><Sparkles size={13} /> {d.xp}</span></div>
      </motion.div>
    );
  };

  return (
    <div className="screen">
      <TopBar title="Missions" onBack={onBack} />
      <div className="section-head"><h3>Daily missions</h3><span className="muted small"><Clock size={13} /> resets in {fmtTime(left / 1000)}</span></div>
      <div className="list">{daily.map((m, i) => row(m.id, m.progress, m.done, i))}</div>
      <div className="section-head"><h3>Lifetime missions</h3><span className="muted small">{LIFETIME.filter((m) => save.missions.lifetime[m.id]?.done).length}/{LIFETIME.length}</span></div>
      <div className="list">{LIFETIME.map((m, i) => { const st = save.missions.lifetime[m.id]; return row(m.id, st?.progress ?? 0, !!st?.done, i); })}</div>
      <p className="muted small center">Rewards are paid automatically the moment a mission completes.</p>
    </div>
  );
}

function TargetIcon() { const I = iconFor('Target'); return <I size={20} />; }
