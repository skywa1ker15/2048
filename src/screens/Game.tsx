import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useAnimationControls } from 'framer-motion';
import { Home, Pause, Play, RotateCcw, Undo2, Lock, Volume2, VolumeX, Music, Trophy, Coins, Sparkles, Target } from 'lucide-react';
import { Board, BoardHandle } from '../components/Board';
import { Btn, CountUp, Modal, fmt, fmtTime, LevelBadge, CoinPill, Confirm, Toggle } from '../components/ui';
import { useReducedMotion, useToday } from '../components/hooks';
import { Dir } from '../game/engine';
import { ModeConfig } from '../game/modes';
import { Session, applyMove, keepPlaying, newSession, summarize, tick, undo, isFinished } from '../game/session';
import { themeById } from '../data/themes';
import type { MergeFx } from '../data/effects';
import { store, useSave, notify, saveGame, clearGame } from '../state/store';
import { GameEndResult, onGameEnd, onMove } from '../state/progression';
import { sound, haptic } from '../audio/sound';
import { fx } from '../fx/particles';

const INTENSITY = [0, 0.5, 1, 1.6];
const KEYS: Record<string, Dir> = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right', W: 'up', S: 'down', A: 'left', D: 'right' };
const MOVE_COOLDOWN = 75;

interface Popup { id: number; text: string; kind: 'score' | 'bonus' | 'xp' }
interface Banner { id: number; text: string; sub?: string }

export function GameScreen({ config, resume, onExit, onRestartMode }: { config: ModeConfig; resume?: Session | null; onExit: () => void; onRestartMode: (c: ModeConfig) => void }) {
  const save = useSave();
  const today = useToday();
  const theme = themeById(save.theme);
  const rm = useReducedMotion();
  const statBest = save.modeStats[config.key];
  const best = statBest?.best ?? 0;

  const [session, setSession] = useState<Session>(() => resume ?? newSession(config, best));
  const ref = useRef(session);
  const boardRef = useRef<BoardHandle>(null);
  const controls = useAnimationControls();
  const [paused, setPaused] = useState(false);
  const [popups, setPopups] = useState<Popup[]>([]);
  const [banner, setBanner] = useState<Banner | null>(null);
  const [end, setEnd] = useState<{ result: GameEndResult; title: string; sub: string } | null>(null);
  const [showWin, setShowWin] = useState(session.status === 'won' && !isFinished(session));
  const [confirmRestart, setConfirmRestart] = useState(false);
  const recorded = useRef<string | null>(null);
  const bestAnnounced = useRef(false);
  const lastMove = useRef(0);
  const pending = useRef<Dir | null>(null);
  const pendingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const popupId = useRef(1);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const commit = useCallback((s: Session) => {
    ref.current = s;
    setSession(s);
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      const cur = ref.current;
      if (isFinished(cur)) clearGame(cur.config.key);
      else saveGame(cur.config.key, { ...cur, ghosts: [] });
    }, 200);
  }, []);

  const cancelTimers = useCallback(() => {
    if (saveTimer.current) { clearTimeout(saveTimer.current); saveTimer.current = null; }
    if (pendingTimer.current) { clearTimeout(pendingTimer.current); pendingTimer.current = null; }
    pending.current = null;
  }, []);

  useEffect(() => () => {
    cancelTimers();
    const cur = ref.current;
    if (!isFinished(cur) && cur.moves > 0) saveGame(cur.config.key, { ...cur, ghosts: [] });
  }, []);

  /** Leave to the menu, writing the run first so the menu's Continue sees the latest state. */
  const exit = useCallback(() => {
    cancelTimers();
    const cur = ref.current;
    if (isFinished(cur)) clearGame(cur.config.key);
    else if (cur.moves > 0) saveGame(cur.config.key, { ...cur, ghosts: [] });
    onExit();
  }, [cancelTimers, onExit]);

  const pop = useCallback((text: string, kind: Popup['kind']) => {
    const id = popupId.current++;
    setPopups((p) => [...p.filter((x) => x.kind !== kind), { id, text, kind }]);
    setTimeout(() => setPopups((p) => p.filter((x) => x.id !== id)), 900);
  }, []);

  const showBanner = useCallback((text: string, sub?: string) => {
    const id = Date.now();
    setBanner({ id, text, sub });
    setTimeout(() => setBanner((b) => (b && b.id === id ? null : b)), 1600);
  }, []);

  const shake = useCallback((power: number) => {
    const s = store.get().settings;
    if (!s.shake || rm) return;
    const p = Math.min(10, power);
    controls.start({ x: [0, -p, p, -p * 0.6, p * 0.6, 0], y: [0, p * 0.4, -p * 0.4, 0], transition: { duration: 0.35 } });
  }, [controls, rm]);

  /** Records the finished game exactly once. */
  const finish = useCallback((s: Session) => {
    if (recorded.current === s.uid) return;
    recorded.current = s.uid;
    clearGame(s.config.key);
    const summary = summarize(s);
    const result = onGameEnd(store.get(), summary, today);
    store.set(result.save);
    notify(result.notes);
    const reason = s.endReason;
    let title = 'Game Over';
    let sub = 'No moves left';
    if (summary.won && s.config.id !== 'classic' && s.config.id !== 'endless') { title = s.config.id === 'sprint' ? 'Sprint Complete!' : 'Objective Complete!'; sub = `${s.moves} moves`; }
    else if (reason === 'time') { title = "Time's Up!"; sub = 'Final score locked in'; }
    else if (reason === 'moves') { title = 'Out of Moves'; sub = s.config.objective; }
    else if (reason === 'quit') { title = 'Game Ended'; sub = 'Progress recorded'; }
    else if (summary.won) { title = 'Legendary Run'; sub = `You reached ${fmt(s.maxTile)}`; }
    if (summary.won) { sound.victory(); fx.confetti(theme.particles.concat(['#ffffff']), Math.round(140 * INTENSITY[store.get().settings.particles])); }
    else sound.gameOver();
    return { result, title, sub };
  }, [today, theme]);

  const endNow = useCallback((s: Session) => {
    const r = finish(s);
    if (r) setTimeout(() => setEnd(r), rm ? 0 : 650);
  }, [finish, rm]);

  const doMove = useCallback((dir: Dir) => {
    const cur = ref.current;
    const { session: next, events } = applyMove(cur, dir);
    if (!events.moved) return;
    lastMove.current = performance.now();
    commit(next);
    const settings = store.get().settings;
    const prevHighest = store.get().counters.highestTile;

    // sound + feel
    if (events.merges.length) {
      const top = Math.max(...events.merges);
      if (top >= 512) { sound.bigMerge(top); shake(top >= 2048 ? 10 : top >= 1024 ? 7 : 4); haptic([20, 30, 20], settings.haptics); }
      else { sound.merge(top); haptic(8, settings.haptics); }
      // particles
      const intensity = INTENSITY[settings.particles] * (rm ? 0.3 : 1);
      if (intensity > 0) {
        fx.additive = !theme.light;
        const kind = store.get().mergeFx as MergeFx;
        setTimeout(() => {
          for (const t of events.mergedTiles) {
            const c = boardRef.current?.center(t.row, t.col);
            if (c) fx.emit(kind, c.x, c.y, c.size, theme.particles, intensity, t.value);
          }
        }, rm ? 0 : 90);
      }
    } else sound.move();

    // progression
    const r = onMove(store.get(), { merges: events.merges, combo: events.combo, newMax: events.newPeak, moves: next.moves, score: next.score, credit: events.credit }, today);
    store.set(r.save);
    notify(r.notes);
    if (events.gained) pop(`+${fmt(events.gained)}`, 'score');
    if (events.bonus) pop(`+${fmt(events.bonus)} combo`, 'bonus');
    if (r.xp) pop(`+${r.xp} XP`, 'xp');

    if (events.newMax && events.newMax >= 256 && events.newMax > prevHighest) {
      showBanner(`${fmt(events.newMax)}!`, 'New highest tile ever');
      const c = boardRef.current?.center(1.5, 1.5);
      if (c && settings.particles) fx.fountain(c.x, c.y, theme.particles, Math.round(50 * INTENSITY[settings.particles]));
    } else if (!bestAnnounced.current && next.startBest > 0 && next.score > next.startBest && next.config.id !== 'sprint') {
      bestAnnounced.current = true;
      showBanner('NEW BEST!', `Beat ${fmt(next.startBest)}`);
      if (settings.particles) fx.confetti(theme.particles, Math.round(60 * INTENSITY[settings.particles]));
    }

    if (events.justWon && next.config.id === 'classic') {
      setTimeout(() => {
        if (ref.current.status !== 'won' || ref.current.uid !== next.uid) return; // undone / restarted meanwhile
        setShowWin(true);
        sound.victory();
        const c = boardRef.current?.center(1.5, 1.5);
        const n = INTENSITY[store.get().settings.particles];
        if (c && n) { fx.fountain(c.x, c.y, theme.particles.concat('#ffffff'), Math.round(90 * n)); fx.confetti(theme.particles.concat('#ffffff'), Math.round(160 * n)); }
      }, rm ? 0 : 450);
    } else if (events.justWon && next.config.id === 'endless') {
      showBanner('2048!', 'Legendary — keep climbing');
      sound.victory();
      fx.confetti(theme.particles, Math.round(120 * INTENSITY[settings.particles]));
    }
    if (events.justEnded) endNow(next);
  }, [commit, endNow, pop, shake, showBanner, theme, today, rm]);

  const blocked = paused || !!end || showWin || confirmRestart;
  const blockedRef = useRef(blocked);
  blockedRef.current = blocked;

  /** Input entry point: rate limits moves while buffering one pending input so fast play feels responsive. */
  const input = useCallback((dir: Dir) => {
    if (blockedRef.current) return;
    sound.unlock();
    const wait = MOVE_COOLDOWN - (performance.now() - lastMove.current);
    if (wait <= 0 && !pendingTimer.current) { doMove(dir); return; }
    pending.current = dir;
    if (!pendingTimer.current) {
      pendingTimer.current = setTimeout(() => {
        pendingTimer.current = null;
        const d = pending.current; pending.current = null;
        if (d && !blockedRef.current) doMove(d);
      }, Math.max(0, wait));
    }
  }, [doMove]);

  const doUndo = useCallback(() => {
    const cur = ref.current;
    if (!cur.config.allowUndo || !cur.history.length || blockedRef.current && !showWin) return;
    setShowWin(false);
    commit(undo(cur));
    sound.click();
  }, [commit, showWin]);

  const restart = useCallback(() => {
    const cur = ref.current;
    cancelTimers();
    if (!isFinished(cur) && cur.moves > 0) {
      const ended: Session = { ...cur, status: 'over', endReason: 'quit' };
      ref.current = ended; // so the unmount cleanup doesn't re-save the recorded run
      finish(ended);
    }
    clearGame(cur.config.key);
    setEnd(null); setShowWin(false); setPaused(false); setConfirmRestart(false);
    bestAnnounced.current = false;
    fx.clear();
    onRestartMode(cur.config);
  }, [finish, onRestartMode, cancelTimers]);

  // keyboard
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.metaKey || e.altKey) return;
      if ((e.key === 'z' || e.key === 'Z') && (e.ctrlKey || !e.shiftKey)) { e.preventDefault(); doUndo(); return; }
      if (e.ctrlKey) return;
      const d = KEYS[e.key];
      if (d) { e.preventDefault(); input(d); return; }
      if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') {
        if (end || showWin || confirmRestart || isFinished(ref.current)) return;
        if (e.key === 'Escape' && blockedRef.current) return;
        setPaused((p) => !p);
      }
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [input, doUndo, end, showWin, confirmRestart]);

  // swipe (pointer events cover touch, pen and mouse-drag)
  const start = useRef<{ x: number; y: number; t: number; id: number } | null>(null);
  const onPointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('button, input, .modal')) return;
    start.current = { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId };
  };
  const onPointerUp = (e: React.PointerEvent) => {
    const s = start.current;
    start.current = null;
    if (!s || s.id !== e.pointerId) return;
    const dx = e.clientX - s.x, dy = e.clientY - s.y;
    const ax = Math.abs(dx), ay = Math.abs(dy);
    if (Math.max(ax, ay) < 22 || performance.now() - s.t > 1200) return;
    input(ax > ay ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up');
  };

  // timer
  useEffect(() => {
    let last = performance.now();
    const id = setInterval(() => {
      const now = performance.now();
      const dt = (now - last) / 1000;
      last = now;
      const cur = ref.current;
      if (blockedRef.current || document.hidden || cur.status !== 'playing') return;
      const next = tick(cur, dt);
      ref.current = next;
      if (next.timeLeft !== cur.timeLeft || Math.floor(next.elapsed) !== Math.floor(cur.elapsed)) setSession(next);
      if (next.status === 'over') { commit(next); endNow(next); }
    }, 200);
    return () => clearInterval(id);
  }, [commit, endNow]);

  // auto-pause when app is backgrounded
  useEffect(() => {
    const persist = () => { const cur = ref.current; if (!isFinished(cur) && cur.moves > 0) saveGame(cur.config.key, { ...cur, ghosts: [] }); };
    const h = () => { if (document.hidden) { persist(); if (ref.current.status === 'playing' && !end) setPaused(true); } };
    document.addEventListener('visibilitychange', h);
    window.addEventListener('pagehide', persist);
    return () => { document.removeEventListener('visibilitychange', h); window.removeEventListener('pagehide', persist); };
  }, [end]);

  // a resumed session that had already ended (e.g. closed during the end animation)
  useEffect(() => { if (isFinished(session) && !end) endNow(session); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const cfg = session.config;
  const third = useMemo(() => {
    if (session.timeLeft !== null) return { label: 'Time', value: fmtTime(session.timeLeft), warn: session.timeLeft <= 15 };
    if (cfg.moveLimit) return { label: 'Moves left', value: String(Math.max(0, cfg.moveLimit - session.moves)), warn: cfg.moveLimit - session.moves <= 15 };
    return { label: 'Moves', value: fmt(session.moves), warn: false };
  }, [session.timeLeft, session.moves, cfg.moveLimit]);
  const bestLabel = cfg.id === 'sprint' ? (statBest?.bestMoves ? `${statBest.bestMoves} mv` : '—') : fmt(Math.max(best, session.score));
  const objectivePct = cfg.target ? Math.min(1, Math.log2(session.maxTile) / Math.log2(cfg.target)) : cfg.scoreTarget ? Math.min(1, session.score / cfg.scoreTarget) : null;

  return (
    <div className="game-screen" onPointerDown={onPointerDown} onPointerUp={onPointerUp} onPointerCancel={() => (start.current = null)}>
      <header className="game-top">
        <Btn variant="ghost" className="icon-btn" onClick={exit} title="Main menu"><Home size={20} /></Btn>
        <div className="game-mode">
          <div className="game-mode-name">{cfg.name}</div>
          <div className="xp-anchor">
            <LevelBadge compact />
            <AnimatePresence>
              {popups.filter((p) => p.kind === 'xp').map((p) => (
                <motion.div key={p.id} className="popup popup-xp" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: -4 }} exit={{ opacity: 0, y: -14 }} transition={{ duration: 0.35 }}>{p.text}</motion.div>
              ))}
            </AnimatePresence>
          </div>
        </div>
        <div className="row gap-s">
          <CoinPill />
          <Btn variant="ghost" className="icon-btn" onClick={() => setPaused(true)} title="Pause" disabled={!!end || showWin || confirmRestart || isFinished(session)}><Pause size={20} /></Btn>
        </div>
      </header>

      <div className="game-main">
        <div className="game-hud">
          <div className="hud">
            <div className="hud-box hud-score">
              <div className="hud-label">Score</div>
              <div className="hud-value"><CountUp value={session.score} duration={250} /></div>
              <div className="popups">
                <AnimatePresence>
                  {popups.filter((p) => p.kind !== 'xp').map((p) => (
                    <motion.div key={p.id} className={`popup popup-${p.kind}`} initial={{ opacity: 0, y: 0, scale: 0.8 }} animate={{ opacity: 1, y: -28, scale: 1 }} exit={{ opacity: 0, y: -48 }} transition={{ duration: 0.5 }}>{p.text}</motion.div>
                  ))}
                </AnimatePresence>
              </div>
            </div>
            <div className="hud-box"><div className="hud-label">{cfg.id === 'sprint' ? 'Best' : 'Best'}</div><div className="hud-value">{bestLabel}</div></div>
            <div className={`hud-box ${third.warn ? 'warn' : ''}`}><div className="hud-label">{third.label}</div><div className="hud-value">{third.value}</div></div>
          </div>
          {cfg.id !== 'classic' && cfg.id !== 'endless' && (
            <div className="objective">
              <Target size={14} /> <span>{cfg.objective}</span>
              {objectivePct !== null && <div className="objective-bar"><div style={{ width: `${objectivePct * 100}%` }} /></div>}
            </div>
          )}
          <div className="combo-row">
            <AnimatePresence>
              {session.combo >= 2 && (
                <motion.div key={session.combo} className="combo" initial={{ scale: 1.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ opacity: 0, scale: 0.8 }}>
                  <Sparkles size={14} /> COMBO x{session.combo}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        <motion.div className={`board-wrap ${paused ? 'paused' : ''}`} animate={controls}>
          <Board ref={boardRef} tiles={session.tiles} ghosts={session.ghosts} turn={session.turn} theme={theme} tileStyle={save.tileStyle} glow={save.settings.glow} reducedMotion={rm} glitch={save.mergeFx === 'glitch' && !rm} />
          <AnimatePresence>
            {banner && (
              <motion.div key={banner.id} className="banner" initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 1.2 }} transition={{ type: 'spring', stiffness: 300, damping: 18 }}>
                <div className="banner-text">{banner.text}</div>
                {banner.sub && <div className="banner-sub">{banner.sub}</div>}
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>

        <div className="game-controls">
          <Btn variant="soft" onClick={doUndo} disabled={!cfg.allowUndo || !session.history.length || session.status === 'over'} title={cfg.allowUndo ? 'Undo last move (Z)' : 'Undo is disabled in this mode'}>
            {cfg.allowUndo ? <Undo2 size={18} /> : <Lock size={16} />} Undo{cfg.allowUndo && session.history.length ? <span className="badge">{session.history.length}</span> : null}
          </Btn>
          <Btn variant="soft" onClick={() => (session.moves > 3 && !isFinished(session) ? setConfirmRestart(true) : restart())} title="New game"><RotateCcw size={18} /> New Game</Btn>
        </div>
        <div className="hint">Swipe or use arrow keys / WASD</div>
      </div>

      <Modal open={paused} onClose={() => setPaused(false)} title="Paused">
        <div className="pause-stats">
          <div><span>Score</span><b>{fmt(session.score)}</b></div>
          <div><span>Moves</span><b>{session.moves}</b></div>
          <div><span>Best tile</span><b>{session.maxTile}</b></div>
        </div>
        <div className="pause-toggles">
          <label><Volume2 size={16} /> Sound <Toggle label="Sound effects" value={save.settings.sfxOn} onChange={(v) => store.update((s) => ({ ...s, settings: { ...s.settings, sfxOn: v } }))} /></label>
          <label><Music size={16} /> Music <Toggle label="Music" value={save.settings.musicOn} onChange={(v) => store.update((s) => ({ ...s, settings: { ...s.settings, musicOn: v } }))} /></label>
          <label>{save.settings.muted ? <VolumeX size={16} /> : <Volume2 size={16} />} Mute all <Toggle label="Mute" value={save.settings.muted} onChange={(v) => store.update((s) => ({ ...s, settings: { ...s.settings, muted: v } }))} /></label>
        </div>
        <div className="col gap">
          <Btn big onClick={() => setPaused(false)}><Play size={18} /> Resume</Btn>
          <div className="row gap">
            <Btn variant="ghost" onClick={() => { setPaused(false); setConfirmRestart(true); }}><RotateCcw size={16} /> Restart</Btn>
            <Btn variant="ghost" onClick={exit}><Home size={16} /> Menu</Btn>
          </div>
        </div>
      </Modal>

      <Confirm open={confirmRestart} title="Start a new game?" body="Your current run will end and be recorded in your stats." confirm="New Game" variant="primary" onCancel={() => setConfirmRestart(false)} onConfirm={restart} />

      <Modal open={showWin} dismissable={false} title="">
        <div className="end">
          <motion.div className="end-trophy" initial={{ rotate: -20, scale: 0 }} animate={{ rotate: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 200, damping: 10 }}><Trophy size={56} /></motion.div>
          <h2 className="end-title shimmer">2048!</h2>
          <p className="end-sub">You unlocked the legendary tile.</p>
          <div className="end-score"><span>Score</span><b>{fmt(session.score)}</b></div>
          <div className="col gap">
            <Btn big variant="gold" onClick={() => { const next = keepPlaying(ref.current); setShowWin(false); commit(next); if (isFinished(next)) endNow(next); }}><Play size={18} /> Keep Playing</Btn>
            <div className="row gap">
              <Btn variant="ghost" onClick={restart}><RotateCcw size={16} /> New Game</Btn>
              <Btn variant="ghost" onClick={exit}><Home size={16} /> Menu</Btn>
            </div>
          </div>
        </div>
      </Modal>

      <Modal open={!!end} dismissable={false}>
        {end && (
          <div className="end">
            <h2 className={`end-title ${end.result.newBest ? 'shimmer' : ''}`}>{end.title}</h2>
            <p className="end-sub">{end.sub}</p>
            {end.result.newBest && <motion.div className="new-best" initial={{ scale: 0 }} animate={{ scale: [0, 1.2, 1] }}>NEW BEST SCORE</motion.div>}
            <div className="end-grid">
              <div><span>Score</span><b><CountUp value={session.score} duration={900} /></b></div>
              <div><span>Best tile</span><b>{fmt(session.maxTile)}</b></div>
              <div><span>Moves</span><b>{session.moves}</b></div>
              <div><span>Max combo</span><b>x{session.maxCombo}</b></div>
            </div>
            <div className="rewards">
              <motion.div className="reward coins" initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.3 }}><Coins size={18} /> +<CountUp value={end.result.coins} duration={1000} /></motion.div>
              <motion.div className="reward xp" initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.45 }}><Sparkles size={18} /> +{end.result.xp} XP</motion.div>
              {end.result.dailyCompleted && <div className="reward daily">Daily Challenge complete +150</div>}
            </div>
            <div className="col gap">
              <Btn big onClick={restart}><RotateCcw size={18} /> Play Again</Btn>
              <Btn variant="ghost" onClick={exit}><Home size={16} /> Main Menu</Btn>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
