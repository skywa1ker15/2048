import { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Theme } from '../data/themes';
import { AmbientRenderer } from '../fx/ambient';

export function Background({ theme, level, reducedMotion }: { theme: Theme; level: number; reducedMotion: boolean }) {
  return (
    <div className="bg-root" aria-hidden>
      <AnimatePresence>
        <motion.div key={theme.id} className="bg-layer" style={{ background: theme.bg }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.8 }}>
          {theme.ambient === 'synth' && <><div className="synth-sun" /><div className="synth-grid" /></>}
          {level > 0 && theme.ambient !== 'none' && <AmbientCanvas theme={theme} density={level === 1 ? 0.5 : 1} animate={!reducedMotion} />}
        </motion.div>
      </AnimatePresence>
      <div className="bg-vignette" />
    </div>
  );
}

function AmbientCanvas({ theme, density, animate }: { theme: Theme; density: number; animate: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (!ref.current) return;
    const r = new AmbientRenderer(ref.current, theme.ambient, theme.ambientColors, density, animate);
    const onResize = () => r.resize();
    window.addEventListener('resize', onResize);
    return () => { r.destroy(); window.removeEventListener('resize', onResize); };
  }, [theme, density, animate]);
  return <canvas ref={ref} className="ambient" />;
}
