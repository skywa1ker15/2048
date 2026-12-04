import { forwardRef, memo, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState } from 'react';
import type { Tile } from '../game/engine';
import { Theme, tileColors } from '../data/themes';
import { rgba, shade } from '../data/color';

export interface BoardHandle {
  /** viewport-space centre + tile size of a cell */
  center(row: number, col: number): { x: number; y: number; size: number } | null;
}

interface Props {
  tiles: Tile[];
  ghosts: Tile[];
  turn: number;
  theme: Theme;
  tileStyle: string;
  glow: number;
  reducedMotion: boolean;
  glitch?: boolean;
  size?: number;
}

function geometry(w: number, size: number) {
  const gap = Math.max(4, w * 0.028);
  const cell = (w - gap * (size + 1)) / size;
  return { gap, cell };
}

export const Board = forwardRef<BoardHandle, Props>(function Board({ tiles, ghosts, turn, theme, tileStyle, glow, reducedMotion, glitch, size = 4 }, ref) {
  const el = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(0);
  // turn whose ghosts have finished animating; ghosts show while it lags behind `turn`
  const [hiddenTurn, setHiddenTurn] = useState(turn);

  useLayoutEffect(() => {
    const node = el.current;
    if (!node) return;
    const ro = new ResizeObserver(() => setW(node.clientWidth));
    ro.observe(node);
    setW(node.clientWidth);
    return () => ro.disconnect();
  }, []);

  // ghosts (tiles consumed by a merge) are only shown while they slide into their target
  // (derived during render so the consumed tile's DOM node is kept on the very first frame and can slide)
  useEffect(() => {
    if (hiddenTurn === turn) return;
    const id = setTimeout(() => setHiddenTurn(turn), reducedMotion ? 0 : 130);
    return () => clearTimeout(id);
  }, [turn, hiddenTurn, reducedMotion]);

  const { gap, cell } = geometry(w, size);

  useImperativeHandle(ref, () => ({
    center(row, col) {
      const node = el.current;
      if (!node || !w) return null;
      const r = node.getBoundingClientRect();
      const scale = r.width / node.clientWidth || 1;
      return { x: r.left + (node.clientLeft + gap + col * (cell + gap) + cell / 2) * scale, y: r.top + (node.clientTop + gap + row * (cell + gap) + cell / 2) * scale, size: cell * scale };
    }
  }), [w, gap, cell]);

  const cells = [];
  for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) {
    cells.push(<div key={`c${r}-${c}`} className="cell" style={{ width: cell, height: cell, transform: `translate(${gap + c * (cell + gap)}px, ${gap + r * (cell + gap)}px)`, borderRadius: radius(theme, cell) }} />);
  }

  const showGhosts = hiddenTurn !== turn;
  const list: Array<{ t: Tile; ghost: boolean }> = [
    ...(showGhosts ? ghosts.map((t) => ({ t, ghost: true })) : []),
    ...tiles.map((t) => ({ t, ghost: false }))
  ];

  return (
    <div ref={el} className={`board style-${tileStyle} ${reducedMotion ? 'rm' : ''} ${theme.holo ? 'holo' : ''}`} style={{ borderRadius: radius(theme, cell) * 1.5 + gap }}>
      {w > 0 && cells}
      {w > 0 && list.map(({ t, ghost }) => (
        <TileView
          key={t.id} value={t.value} x={gap + t.col * (cell + gap)} y={gap + t.row * (cell + gap)} size={cell}
          isNew={!!t.isNew && !ghost} merged={!!t.mergedFrom && !ghost} ghost={ghost}
          theme={theme} tileStyle={tileStyle} glow={glow} glitch={!!glitch && !!t.mergedFrom && !ghost} turn={turn}
        />
      ))}
    </div>
  );
});

function radius(theme: Theme, cell: number) {
  return theme.radius >= 50 ? cell * 0.5 : Math.min(cell * 0.3, (theme.radius / 100) * cell * 1.3);
}

export function tileVisual(theme: Theme, value: number, tileStyle: string, glow: number, size: number) {
  const c = tileColors(theme, value);
  const g = c.glowAmount * glow;
  const digits = String(value).length;
  const fontSize = size * (digits <= 2 ? 0.46 : digits === 3 ? 0.38 : digits === 4 ? 0.3 : 0.24);
  const style: React.CSSProperties = { fontSize, borderRadius: radius(theme, size), color: c.text };
  switch (tileStyle) {
    case 'glass':
      style.background = `linear-gradient(145deg, ${rgba(c.base, 0.55)}, ${rgba(c.base, 0.25)})`;
      style.border = `1px solid ${rgba('#ffffff', 0.35)}`;
      style.boxShadow = `inset 0 1px 0 ${rgba('#ffffff', 0.45)}, 0 8px 24px ${rgba(c.base, 0.25 + g * 0.35)}`;
      style.backdropFilter = 'blur(6px)';
      style.color = theme.light ? c.text : '#ffffff';
      style.textShadow = `0 0 ${8 + g * 10}px ${rgba(c.base, 0.9)}`;
      break;
    case 'neon':
      style.background = rgba(theme.light ? '#ffffff' : '#000000', theme.light ? 0.55 : 0.4);
      style.border = `2px solid ${c.base}`;
      style.boxShadow = `0 0 ${6 + g * 18}px ${rgba(c.base, 0.6 + g * 0.3)}, inset 0 0 ${6 + g * 12}px ${rgba(c.base, 0.45)}`;
      style.color = theme.light ? c.base : '#ffffff';
      style.textShadow = `0 0 6px ${c.base}, 0 0 ${10 + g * 14}px ${c.base}`;
      break;
    case 'candy':
      style.background = c.gradient;
      style.boxShadow = `inset 0 ${-size * 0.07}px 0 rgba(0,0,0,0.25), inset 0 ${size * 0.05}px 0 rgba(255,255,255,0.35), 0 ${size * 0.06}px 0 rgba(0,0,0,0.25), 0 0 ${g * 26}px ${rgba(c.base, g * 0.7)}`;
      break;
    case 'retro':
      style.background = c.base;
      style.borderRadius = Math.max(2, size * 0.04);
      style.border = `${Math.max(2, size * 0.05)}px solid ${rgba('#000000', 0.45)}`;
      style.boxShadow = `inset ${size * 0.06}px ${size * 0.06}px 0 rgba(255,255,255,0.28), inset ${-size * 0.06}px ${-size * 0.06}px 0 rgba(0,0,0,0.3), ${size * 0.05}px ${size * 0.05}px 0 rgba(0,0,0,0.4)`;
      style.fontFamily = 'var(--display)';
      style.fontSize = (style.fontSize as number) * 0.85;
      break;
    case 'metal':
      style.background = `linear-gradient(135deg, ${shade(c.base, 0.35)} 0%, ${c.base} 30%, ${shade(c.base, -0.15)} 55%, ${shade(c.base, 0.25)} 78%, ${shade(c.base, -0.25)} 100%)`;
      style.border = `1px solid ${rgba('#ffffff', 0.4)}`;
      style.boxShadow = `inset 0 1px 0 rgba(255,255,255,0.6), inset 0 -2px 4px rgba(0,0,0,0.3), 0 4px 12px rgba(0,0,0,0.35), 0 0 ${g * 24}px ${rgba(c.base, g * 0.6)}`;
      style.textShadow = '0 1px 0 rgba(255,255,255,0.35)';
      break;
    default:
      style.background = c.gradient;
      style.boxShadow = `inset 0 1px 0 rgba(255,255,255,0.22), 0 4px 14px rgba(0,0,0,0.25), 0 0 ${g * 30}px ${rgba(c.base, g * 0.75)}`;
  }
  return style;
}

const TileView = memo(function TileView({ value, x, y, size, isNew, merged, ghost, theme, tileStyle, glow, glitch, turn }: {
  value: number; x: number; y: number; size: number; isNew: boolean; merged: boolean; ghost: boolean; theme: Theme; tileStyle: string; glow: number; glitch: boolean; turn: number;
}) {
  const style = tileVisual(theme, value, tileStyle, glow, size);
  const anim = merged ? 'anim-merge' : isNew ? 'anim-new' : '';
  return (
    <div className={`tile ${ghost ? 'ghost' : ''} ${merged ? 'is-merged' : ''}`} style={{ width: size, height: size, transform: `translate3d(${x}px, ${y}px, 0)` }} data-value={value}>
      <div key={anim ? `${anim}-${turn}` : 'static'} className={`tile-inner ${anim} ${glitch ? 'glitch' : ''} ${value >= 2048 ? 'super' : ''}`} style={style}>
        <span>{value}</span>
      </div>
    </div>
  );
});
