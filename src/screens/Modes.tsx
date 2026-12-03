import { useState } from 'react';
import { motion } from 'framer-motion';
import { Crown, Timer, Footprints, Infinity as InfinityIcon, CalendarDays, Zap, ChevronRight } from 'lucide-react';
import { TopBar, Segmented, fmt } from '../components/ui';
import { MODES, ModeId, getModeConfig, ModeConfig } from '../game/modes';
import { useSave, loadGame } from '../state/store';
import { validSession } from '../game/session';
import { useToday } from '../components/hooks';

const ICON: Record<ModeId, typeof Crown> = { classic: Crown, timeAttack: Timer, moveLimit: Footprints, endless: InfinityIcon, daily: CalendarDays, sprint: Zap };

export function Modes({ onBack, onStart }: { onBack: () => void; onStart: (c: ModeConfig) => void }) {
  const save = useSave();
  const today = useToday();
  const [sprint, setSprint] = useState<512 | 1024>(512);
  return (
    <div className="screen">
      <TopBar title="Choose Mode" onBack={onBack} />
      <div className="mode-list">
        {MODES.map((m, i) => {
          const cfg = getModeConfig(m.id, { sprintTarget: sprint, date: today });
          const st = save.modeStats[cfg.key];
          const Icon = ICON[m.id];
          const saved = loadGame(cfg.key);
          const inProgress = validSession(saved, today) && saved.moves > 0;
          const bestText = m.id === 'sprint' ? (st?.bestMoves ? `Best: ${st.bestMoves} moves` : 'No record yet') : st?.best ? `Best: ${fmt(st.best)}` : 'No record yet';
          return (
            <motion.div key={m.id} className="mode-card" style={{ ['--mc' as string]: m.color }} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }}>
              <button className="mode-main" onClick={() => onStart(cfg)} aria-label={`Play ${m.name}`}>
                <div className="mode-icon"><Icon size={26} /></div>
                <div className="mode-body">
                  <div className="mode-name">{m.name} {inProgress && <span className="tag">In progress</span>}</div>
                  <div className="mode-tag">{m.id === 'daily' ? cfg.objective : m.tagline}</div>
                  <div className="mode-desc">{m.desc}</div>
                  <div className="mode-best">{bestText}{st?.played ? ` · ${st.played} played` : ''}</div>
                </div>
                <ChevronRight size={20} />
              </button>
              {m.id === 'sprint' && (
                <div className="mode-extra"><span>Target</span><Segmented value={sprint} onChange={setSprint} options={[{ value: 512, label: '512' }, { value: 1024, label: '1024' }]} /></div>
              )}
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
