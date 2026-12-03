import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Coins, Sparkles } from 'lucide-react';
import { onToast, Toast, store } from '../state/store';
import { iconFor } from './icons';
import { sound } from '../audio/sound';
import { fx } from '../fx/particles';
import { themeById } from '../data/themes';

const LABEL: Record<Toast['kind'], string> = { achievement: 'Achievement unlocked', level: 'Level up', mission: 'Mission complete', reward: 'Reward' };

export function Toasts() {
  const [list, setList] = useState<Toast[]>([]);
  useEffect(() => onToast((t) => {
    setList((l) => [...l.slice(-1), t]);
    const s = store.get();
    const theme = themeById(s.theme);
    if (t.kind === 'achievement') sound.achievement();
    else if (t.kind === 'level') {
      sound.levelUp();
      if (s.settings.particles) fx.confetti(theme.particles.concat('#ffffff'), 50 * s.settings.particles);
    } else sound.coin();
    setTimeout(() => setList((l) => l.filter((x) => x.key !== t.key)), t.kind === 'level' ? 2800 : 2300);
  }), []);

  return (
    <div className="toasts" aria-live="polite">
      <AnimatePresence>
        {list.map((t) => {
          const Icon = iconFor(t.icon);
          return (
            <motion.div key={t.key} layout className={`toast toast-${t.kind}`} initial={{ opacity: 0, y: -30, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, x: 60 }} transition={{ type: 'spring', stiffness: 380, damping: 26 }}>
              <div className="toast-icon"><Icon size={22} /></div>
              <div className="toast-body">
                <div className="toast-label">{LABEL[t.kind]}</div>
                <div className="toast-title">{t.title}</div>
                <div className="toast-sub">{t.sub}</div>
              </div>
              <div className="toast-rewards">
                {t.coins ? <span><Coins size={13} />+{t.coins}</span> : null}
                {t.xp ? <span><Sparkles size={13} />+{t.xp}</span> : null}
              </div>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
