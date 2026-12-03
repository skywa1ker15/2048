import { ReactNode, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, Coins, X } from 'lucide-react';
import { useSave } from '../state/store';
import { xpForLevel } from '../state/progression';
import { sound } from '../audio/sound';

export function fmt(n: number) { return Math.round(n).toLocaleString(); }
export function fmtTime(sec: number) {
  sec = Math.max(0, Math.ceil(sec));
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  return h ? `${h}h ${m}m` : `${m}:${String(s).padStart(2, '0')}`;
}

export function Btn({ children, onClick, variant = 'primary', disabled, className = '', title, big }: {
  children: ReactNode; onClick?: (e: React.MouseEvent) => void; variant?: 'primary' | 'ghost' | 'gold' | 'danger' | 'soft'; disabled?: boolean; className?: string; title?: string; big?: boolean;
}) {
  return (
    <motion.button
      whileTap={disabled ? undefined : { scale: 0.95 }}
      whileHover={disabled ? undefined : { y: -1 }}
      className={`btn btn-${variant} ${big ? 'btn-big' : ''} ${className}`}
      disabled={disabled}
      title={title}
      aria-label={title}
      onClick={(e) => { if (disabled) return; sound.click(); onClick?.(e); }}
    >
      {children}
    </motion.button>
  );
}

export function CoinPill({ amount }: { amount?: number }) {
  const save = useSave();
  const value = amount ?? save.coins;
  const [bump, setBump] = useState(0);
  const prev = useRef(value);
  useEffect(() => { if (value > prev.current) setBump((b) => b + 1); prev.current = value; }, [value]);
  return (
    <motion.div key={bump} className="coin-pill" animate={bump ? { scale: [1, 1.18, 1] } : undefined} transition={{ duration: 0.35 }} id="coin-pill">
      <Coins size={16} /> <CountUp value={value} />
    </motion.div>
  );
}

export function CountUp({ value, duration = 600 }: { value: number; duration?: number }) {
  const [shown, setShown] = useState(value);
  const from = useRef(value);
  useEffect(() => {
    const start = performance.now();
    const a = from.current;
    let raf = 0;
    const step = (t: number) => {
      const k = Math.min(1, (t - start) / duration);
      const v = a + (value - a) * (1 - Math.pow(1 - k, 3));
      setShown(v);
      if (k < 1) raf = requestAnimationFrame(step); else from.current = value;
    };
    raf = requestAnimationFrame(step);
    return () => { cancelAnimationFrame(raf); from.current = value; };
  }, [value, duration]);
  return <span className="num">{fmt(shown)}</span>;
}

export function LevelBadge({ compact }: { compact?: boolean }) {
  const save = useSave();
  const need = xpForLevel(save.level);
  const pct = Math.min(100, (save.xp / need) * 100);
  return (
    <div className={`level ${compact ? 'level-compact' : ''}`} id="level-badge">
      <div className="level-num"><span>LV</span>{save.level}</div>
      <div className="level-bar-wrap">
        <div className="level-bar"><motion.div className="level-fill" animate={{ width: `${pct}%` }} transition={{ type: 'spring', stiffness: 120, damping: 20 }} /></div>
        {!compact && <div className="level-xp">{fmt(save.xp)} / {fmt(need)} XP</div>}
      </div>
    </div>
  );
}

export function Progress({ value, max, color }: { value: number; max: number; color?: string }) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0;
  return <div className="progress"><div className="progress-fill" style={{ width: `${pct}%`, background: color }} /></div>;
}

export function TopBar({ title, onBack, right }: { title: string; onBack: () => void; right?: ReactNode }) {
  return (
    <header className="topbar">
      <Btn variant="ghost" className="icon-btn" onClick={onBack} title="Back"><ChevronLeft size={22} /></Btn>
      <h1 className="topbar-title">{title}</h1>
      <div className="topbar-right">{right ?? <CoinPill />}</div>
    </header>
  );
}

export function Modal({ open, onClose, children, title, wide, dismissable = true }: { open: boolean; onClose?: () => void; children: ReactNode; title?: string; wide?: boolean; dismissable?: boolean }) {
  const dialog = useRef<HTMLDivElement>(null);
  // move focus into the dialog and give it back to the opener on close
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    const id = requestAnimationFrame(() => dialog.current?.focus({ preventScroll: true }));
    return () => { cancelAnimationFrame(id); if (prev && document.contains(prev)) prev.focus?.({ preventScroll: true }); };
  }, [open]);
  useEffect(() => {
    if (!open || !dismissable) return;
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); onClose?.(); } };
    window.addEventListener('keydown', k, true);
    return () => window.removeEventListener('keydown', k, true);
  }, [open, onClose, dismissable]);
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="modal-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, pointerEvents: 'none' }} onClick={() => dismissable && onClose?.()}>
          <motion.div
            ref={dialog} tabIndex={-1}
            role="dialog" aria-modal="true" aria-label={title}
            className={`modal ${wide ? 'modal-wide' : ''}`}
            initial={{ opacity: 0, y: 30, scale: 0.94 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 20, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 320, damping: 26 }}
            onClick={(e) => e.stopPropagation()}
          >
            {dismissable && onClose && <button className="modal-x" aria-label="Close" onClick={onClose}><X size={18} /></button>}
            {title && <h2 className="modal-title">{title}</h2>}
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function Confirm({ open, title, body, confirm, onConfirm, onCancel, variant = 'gold' }: { open: boolean; title: string; body: ReactNode; confirm: ReactNode; onConfirm: () => void; onCancel: () => void; variant?: 'gold' | 'danger' | 'primary' }) {
  return (
    <Modal open={open} onClose={onCancel} title={title}>
      <div className="confirm-body">{body}</div>
      <div className="row gap">
        <Btn variant="ghost" onClick={onCancel}>Cancel</Btn>
        <Btn variant={variant} onClick={onConfirm}>{confirm}</Btn>
      </div>
    </Modal>
  );
}

export function Segmented<T extends string | number>({ value, options, onChange }: { value: T; options: Array<{ value: T; label: string }>; onChange: (v: T) => void }) {
  return (
    <div className="segmented" role="radiogroup">
      {options.map((o) => (
        <button key={String(o.value)} role="radio" aria-checked={o.value === value} className={o.value === value ? 'on' : ''} onClick={() => { sound.click(); onChange(o.value); }}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Toggle({ value, onChange, label }: { value: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button className={`toggle ${value ? 'on' : ''}`} role="switch" aria-checked={value} aria-label={label} onClick={() => { sound.click(); onChange(!value); }}>
      <span className="toggle-knob" />
    </button>
  );
}

export function Slider({ value, onChange, min = 0, max = 1, step = 0.05, label }: { value: number; onChange: (v: number) => void; min?: number; max?: number; step?: number; label: string }) {
  return <input className="slider" type="range" aria-label={label} min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} style={{ ['--pct' as string]: `${((value - min) / (max - min)) * 100}%` }} />;
}

export function SettingRow({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="setting-row">
      <div><div className="setting-label">{label}</div>{hint && <div className="setting-hint">{hint}</div>}</div>
      <div className="setting-control">{children}</div>
    </div>
  );
}
