import { motion } from 'framer-motion';
import { Play, Palette, Wand2, Target, Trophy, BarChart3, Settings, Gift, CalendarDays, ChevronRight, RotateCw, Check } from 'lucide-react';
import { Btn, CoinPill, LevelBadge, fmt } from '../components/ui';
import { useSave } from '../state/store';
import { useToday } from '../components/hooks';
import { dailyStatus } from '../state/progression';
import { themeById } from '../data/themes';
import { dailyObjective } from '../game/modes';
import { ACHIEVEMENTS } from '../data/achievements';
import type { Screen } from '../App';

export function Menu({ go, onPlayDaily, onContinue, continueLabel }: { go: (s: Screen) => void; onPlayDaily: () => void; onContinue?: () => void; continueLabel?: string }) {
  const save = useSave();
  const today = useToday();
  const daily = dailyStatus(save, today);
  const theme = themeById(save.theme);
  const obj = dailyObjective(today);
  const dc = save.dailyChallenge[today];
  const missionsDone = save.missions.date === today ? save.missions.daily.filter((m) => m.done).length : 0;
  const achCount = Object.keys(save.achievements).length;

  const nav: Array<{ s: Screen; label: string; icon: typeof Play; badge?: string; color: string }> = [
    { s: 'themes', label: 'Themes', icon: Palette, color: '#a855f7' },
    { s: 'effects', label: 'Effects', icon: Wand2, color: '#22d3ee' },
    { s: 'missions', label: 'Missions', icon: Target, badge: `${missionsDone}/3`, color: '#f472b6' },
    { s: 'achievements', label: 'Achievements', icon: Trophy, badge: `${achCount}/${ACHIEVEMENTS.length}`, color: '#fbbf24' },
    { s: 'stats', label: 'Statistics', icon: BarChart3, color: '#34d399' },
    { s: 'settings', label: 'Settings', icon: Settings, color: '#94a3b8' }
  ];

  return (
    <div className="screen menu">
      <header className="menu-top">
        <LevelBadge />
        <CoinPill />
      </header>

      <div className="logo-wrap">
        <motion.div className="logo" initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 160, damping: 14 }}>
          {['2', '0', '4', '8'].map((d, i) => (
            <motion.span key={i} className="logo-tile" initial={{ y: -30, opacity: 0, rotate: -10 }} animate={{ y: 0, opacity: 1, rotate: 0 }} transition={{ delay: 0.08 * i, type: 'spring', stiffness: 260, damping: 14 }}>{d}</motion.span>
          ))}
        </motion.div>
        <motion.div className="logo-sub" initial={{ letterSpacing: '0.1em', opacity: 0 }} animate={{ letterSpacing: '0.55em', opacity: 1 }} transition={{ delay: 0.4, duration: 0.8 }}>UNLOCKED</motion.div>
      </div>

      <div className="menu-actions">
        <Btn big className="play-btn" onClick={() => go('modes')}><Play size={22} fill="currentColor" /> PLAY</Btn>
        {onContinue && <Btn variant="soft" onClick={onContinue}><RotateCw size={16} /> Continue {continueLabel}</Btn>}
      </div>

      <div className="menu-cards">
        <motion.button whileTap={{ scale: 0.97 }} className={`card daily-card ${daily.claimedToday ? '' : 'glow-pulse'}`} onClick={() => go('daily')}>
          <div className="card-icon" style={{ background: 'linear-gradient(135deg,#f59e0b,#f472b6)' }}><Gift size={22} /></div>
          <div className="card-body">
            <div className="card-title">Daily Reward</div>
            <div className="card-sub">{daily.claimedToday ? `Claimed · ${save.daily.streak} day streak` : `Day ${daily.dayIndex + 1} · ${fmt(daily.reward)} coins ready`}</div>
          </div>
          {daily.claimedToday ? <Check size={18} /> : <span className="dot" />}
        </motion.button>
        <motion.button whileTap={{ scale: 0.97 }} className="card" onClick={onPlayDaily}>
          <div className="card-icon" style={{ background: 'linear-gradient(135deg,#06b6d4,#6366f1)' }}><CalendarDays size={22} /></div>
          <div className="card-body">
            <div className="card-title">Daily Challenge</div>
            <div className="card-sub">{obj.kind === 'tile' ? `Reach ${obj.target} in ${obj.moves} moves` : `Score ${fmt(obj.target)} in ${obj.moves} moves`}{dc ? ` · ${dc.completed ? 'Completed ✓' : `best ${fmt(dc.best)}`}` : ''}</div>
          </div>
          <ChevronRight size={18} />
        </motion.button>
        <motion.button whileTap={{ scale: 0.97 }} className="card" onClick={() => go('themes')}>
          <div className="card-icon theme-dots" style={{ background: theme.bg }}>
            {theme.palette.slice(4, 8).map((c) => <i key={c} style={{ background: c }} />)}
          </div>
          <div className="card-body">
            <div className="card-title">Active theme</div>
            <div className="card-sub">{theme.name} · {save.ownedThemes.length}/10 owned</div>
          </div>
          <ChevronRight size={18} />
        </motion.button>
      </div>

      <nav className="menu-grid">
        {nav.map((n, i) => (
          <motion.button key={n.s} className="nav-tile" onClick={() => go(n.s)} whileTap={{ scale: 0.94 }} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 + i * 0.04 }}>
            <n.icon size={22} style={{ color: n.color }} />
            <span>{n.label}</span>
            {n.badge && <em>{n.badge}</em>}
          </motion.button>
        ))}
      </nav>
    </div>
  );
}
