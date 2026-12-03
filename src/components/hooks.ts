import { useEffect, useState } from 'react';
import { useSave } from '../state/store';
import { dayKey } from '../state/dates';

export function useReducedMotion(): boolean {
  const save = useSave();
  const [sys, setSys] = useState(() => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    if (typeof matchMedia === 'undefined') return;
    const mq = matchMedia('(prefers-reduced-motion: reduce)');
    const h = () => setSys(mq.matches);
    mq.addEventListener?.('change', h);
    return () => mq.removeEventListener?.('change', h);
  }, []);
  const m = save.settings.reducedMotion;
  return m === 'on' || (m === 'auto' && sys);
}

/** Current local day key; updates after midnight. */
export function useToday(): string {
  const [d, setD] = useState(dayKey());
  useEffect(() => {
    const id = setInterval(() => { const k = dayKey(); setD((p) => (p === k ? p : k)); }, 30_000);
    return () => clearInterval(id);
  }, []);
  return d;
}
