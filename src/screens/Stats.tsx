import { motion } from 'framer-motion';
import { Gamepad2, Layers, Crown, Trophy, Footprints, Gauge, Clock, Sparkles, Star, Medal } from 'lucide-react';
import { TopBar, fmt, fmtTime } from '../components/ui';
import { useSave } from '../state/store';
import { MODES } from '../game/modes';
import { ACHIEVEMENTS } from '../data/achievements';
import { xpForLevel } from '../state/progression';
import { themeById, tileColors } from '../data/themes';

export function Stats({ onBack }: { onBack: () => void }) {
  const save = useSave();
  const c = save.counters;
  const theme = themeById(save.theme);
  const avg = c.gamesPlayed ? c.totalScore / c.gamesPlayed : 0;
  const cards = [
    { icon: Gamepad2, label: 'Games played', value: fmt(c.gamesPlayed) },
    { icon: Trophy, label: 'Highest score', value: fmt(c.highestScore) },
    { icon: Crown, label: 'Highest tile', value: c.highestTile ? fmt(c.highestTile) : '—' },
    { icon: Gauge, label: 'Average score', value: fmt(avg) },
    { icon: Layers, label: 'Total merges', value: fmt(c.totalMerges) },
    { icon: Footprints, label: 'Total moves', value: fmt(c.totalMoves) },
    { icon: Clock, label: 'Play time', value: fmtTime(c.playtimeSec) },
    { icon: Sparkles, label: 'Total XP', value: fmt(save.totalXp) },
    { icon: Star, label: 'Wins', value: fmt(c.wins) },
    { icon: Medal, label: 'Achievements', value: `${Object.keys(save.achievements).length}/${ACHIEVEMENTS.length}` }
  ];
  const rows = MODES.flatMap((m) => (m.id === 'sprint' ? [{ key: 'sprint-512', name: 'Sprint 512', color: m.color }, { key: 'sprint-1024', name: 'Sprint 1024', color: m.color }] : [{ key: m.id, name: m.name, color: m.color }]));
  const maxBest = Math.max(1, ...rows.map((r) => save.modeStats[r.key]?.best ?? 0));
  const pct = (save.xp / xpForLevel(save.level)) * 100;

  return (
    <div className="screen">
      <TopBar title="Statistics" onBack={onBack} />
      <div className="stats-hero panel">
        <div className="ring" style={{ background: `conic-gradient(var(--accent) ${pct}%, rgba(255,255,255,0.08) 0)` }}>
          <div className="ring-inner"><span>LEVEL</span><b>{save.level}</b></div>
        </div>
        <div>
          <div className="muted small">Next level</div>
          <div className="big-num">{fmt(save.xp)} <span className="muted">/ {fmt(xpForLevel(save.level))} XP</span></div>
          <div className="muted small">Lifetime coins earned: {fmt(c.totalCoinsEarned)} · Longest combo x{c.maxCombo}</div>
        </div>
        {c.highestTile > 0 && (
          <div className="hero-tile" style={{ background: tileColors(theme, c.highestTile).gradient, color: tileColors(theme, c.highestTile).text }}>{c.highestTile}</div>
        )}
      </div>
      <div className="stat-grid">
        {cards.map((s, i) => (
          <motion.div key={s.label} className="stat-card" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: i * 0.03 }}>
            <s.icon size={18} />
            <div className="stat-value">{s.value}</div>
            <div className="stat-label">{s.label}</div>
          </motion.div>
        ))}
      </div>
      <div className="section-head"><h3>By mode</h3></div>
      <div className="panel mode-table">
        {rows.map((r) => {
          const st = save.modeStats[r.key];
          return (
            <div key={r.key} className="mode-row">
              <div className="mode-row-name"><i style={{ background: r.color }} />{r.name}</div>
              <div className="mode-row-bar"><motion.div initial={{ width: 0 }} animate={{ width: `${((st?.best ?? 0) / maxBest) * 100}%` }} transition={{ duration: 0.8 }} style={{ background: r.color }} /></div>
              <div className="mode-row-nums">
                <span><b>{fmt(st?.best ?? 0)}</b> best</span>
                <span>{st?.played ?? 0} played</span>
                <span>{st?.bestTile ? `${st.bestTile} tile` : '—'}</span>
                {(r.key.startsWith('sprint') || r.key === 'moveLimit' || r.key === 'daily') && <span>{st?.bestMoves ? `${st.bestMoves} mv` : '—'}</span>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
