import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { Background } from './components/Background';
import { Toasts } from './components/Toasts';
import { useReducedMotion, useToday } from './components/hooks';
import { Menu } from './screens/Menu';
import { Modes } from './screens/Modes';
import { GameScreen } from './screens/Game';
import { ThemeShop, EffectsShop } from './screens/Shop';
import { Achievements, DailyRewards, Missions } from './screens/Progress';
import { Stats } from './screens/Stats';
import { SettingsScreen } from './screens/Settings';
import { store, useSave, loadGame, clearGame } from './state/store';
import { ensureDailyMissions } from './state/progression';
import { themeById } from './data/themes';
import { ModeConfig, getModeConfig } from './game/modes';
import { type Session, validSession } from './game/session';
import { initNativeBack } from './native';
import { sound } from './audio/sound';
import { fx } from './fx/particles';

export type Screen = 'menu' | 'modes' | 'game' | 'themes' | 'effects' | 'achievements' | 'daily' | 'missions' | 'stats' | 'settings';

const RESUME_KEYS = ['classic', 'endless', 'timeAttack', 'moveLimit', 'sprint-512', 'sprint-1024', 'daily'];


export default function App() {
  const save = useSave();
  const today = useToday();
  const rm = useReducedMotion();
  const theme = themeById(save.theme);
  const [screen, setScreen] = useState<Screen>('menu');
  const [game, setGame] = useState<{ config: ModeConfig; resume: Session | null; n: number } | null>(null);
  const fxCanvas = useRef<HTMLCanvasElement>(null);
  const [, setRefresh] = useState(0);

  // theme -> CSS variables
  useEffect(() => {
    const r = document.documentElement.style;
    const vars: Record<string, string> = {
      '--text': theme.text, '--muted': theme.muted, '--accent': theme.accent, '--accent2': theme.accent2,
      '--panel': theme.panel, '--panel-border': theme.panelBorder, '--board': theme.board, '--board-border': theme.boardBorder, '--cell': theme.cell
    };
    Object.entries(vars).forEach(([k, v]) => r.setProperty(k, v));
    document.documentElement.dataset.light = theme.light ? '1' : '0';
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme.light ? '#e8eef2' : '#07040f');
    fx.additive = !theme.light;
  }, [theme]);

  useEffect(() => { document.documentElement.dataset.rm = rm ? '1' : '0'; fx.reducedMotion = rm; }, [rm]);

  // daily missions roll over
  useEffect(() => { const s = ensureDailyMissions(store.get(), today); if (s !== store.get()) store.set(s); }, [today]);

  // audio
  useEffect(() => { sound.apply(save.settings); }, [save.settings]);
  useEffect(() => {
    const unlock = () => { sound.unlock(); sound.apply(store.get().settings); };
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);
    const vis = () => sound.suspend(document.hidden);
    document.addEventListener('visibilitychange', vis);
    return () => { window.removeEventListener('pointerdown', unlock); window.removeEventListener('keydown', unlock); document.removeEventListener('visibilitychange', vis); };
  }, []);

  // fx canvas
  useEffect(() => {
    fx.attach(fxCanvas.current);
    const r = () => fx.resize();
    window.addEventListener('resize', r);
    window.visualViewport?.addEventListener('resize', r);
    return () => { window.removeEventListener('resize', r); window.visualViewport?.removeEventListener('resize', r); };
  }, []);

  // hardware/browser back button returns to the menu instead of leaving the app
  const go = useCallback((s: Screen) => {
    setScreen((cur) => {
      if (cur === s) return cur;
      if (s !== 'menu') history.pushState({ s }, ''); 
      return s;
    });
  }, []);
  const back = useCallback(() => {
    if (history.state && history.state.s) history.back(); else setScreen('menu');
  }, []);
  useEffect(() => {
    if (!history.state) history.replaceState({ root: true }, '');
    const onPop = () => { setScreen((cur) => (cur === 'game' ? 'menu' : 'menu')); fx.clear(); setRefresh((x) => x + 1); };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  // Android hardware back (Capacitor): close dialog → leave screen → minimise app
  const screenRef = useRef(screen);
  screenRef.current = screen;
  useEffect(() => initNativeBack(() => {
    if (document.querySelector('.modal')) { window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); return true; }
    if (screenRef.current !== 'menu') { back(); return true; }
    return false;
  }), [back]);

  const startGame = useCallback((config: ModeConfig, resume: Session | null = null) => {
    if (!resume) {
      const saved = loadGame<Session>(config.key);
      if (validSession(saved, today) && saved.config.key === config.key) resume = saved;
      else if (saved) clearGame(config.key);
    }
    setGame((g) => ({ config, resume, n: (g?.n ?? 0) + 1 }));
    if (screen === 'game') return;
    if (screen === 'modes') { history.replaceState({ s: 'game' }, ''); setScreen('game'); }
    else go('game');
  }, [go, screen, today]);

  const restartMode = useCallback((config: ModeConfig) => {
    const fresh = config.id === 'daily' ? getModeConfig('daily', { date: today }) : config;
    setGame((g) => ({ config: fresh, resume: null, n: (g?.n ?? 0) + 1 }));
  }, [today]);

  const resumable = useMemo(() => {
    if (screen !== 'menu') return null;
    for (const k of RESUME_KEYS) {
      const s = loadGame<Session>(k);
      if (validSession(s, today) && s.moves > 0) return s;
    }
    return null;
  }, [screen, today, game]); // eslint-disable-line react-hooks/exhaustive-deps

  let content: JSX.Element;
  switch (screen) {
    case 'modes': content = <Modes onBack={back} onStart={(c) => startGame(c)} />; break;
    case 'game': content = game ? <GameScreen key={game.n} config={game.config} resume={game.resume} onExit={back} onRestartMode={restartMode} /> : <></>; break;
    case 'themes': content = <ThemeShop onBack={back} />; break;
    case 'effects': content = <EffectsShop onBack={back} />; break;
    case 'achievements': content = <Achievements onBack={back} />; break;
    case 'daily': content = <DailyRewards onBack={back} />; break;
    case 'missions': content = <Missions onBack={back} />; break;
    case 'stats': content = <Stats onBack={back} />; break;
    case 'settings': content = <SettingsScreen onBack={back} />; break;
    default:
      content = <Menu go={go} onPlayDaily={() => startGame(getModeConfig('daily', { date: today }))}
        onContinue={resumable ? () => startGame(resumable.config) : undefined} continueLabel={resumable?.config.name} />;
  }

  return (
    <MotionConfig reducedMotion={rm ? 'always' : 'never'}>
    <div className={`app ${theme.light ? 'light' : 'dark'}`}>
      <Background theme={theme} level={save.settings.bgFx} reducedMotion={rm} />
      <AnimatePresence mode="wait">
        <motion.main key={screen === 'game' ? `game` : screen} className="screen-host" initial={{ opacity: 0, y: rm ? 0 : 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: rm ? 0 : -10 }} transition={{ duration: rm ? 0.1 : 0.22 }}>
          {content}
        </motion.main>
      </AnimatePresence>
      <canvas ref={fxCanvas} className="fx-canvas" aria-hidden />
      <Toasts />
    </div>
    </MotionConfig>
  );
}
