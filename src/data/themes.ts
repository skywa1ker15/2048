import { luminance, shade } from './color';

export type Ambient = 'orbs' | 'rain' | 'snow' | 'embers' | 'fireflies' | 'stars' | 'synth' | 'sparkles' | 'none' | 'prism' | 'petals' | 'bubbles' | 'matrix' | 'aurora';

export interface Theme {
  id: string;
  name: string;
  desc: string;
  price: number;
  requires?: { level?: number; achievement?: string };
  /** light UI (dark text) */
  light?: boolean;
  bg: string;
  ambient: Ambient;
  ambientColors: string[];
  board: string;
  boardBorder: string;
  cell: string;
  panel: string;
  panelBorder: string;
  text: string;
  muted: string;
  accent: string;
  accent2: string;
  palette: string[];
  darkText: string;
  lightText: string;
  glowStrength: number;
  particles: string[];
  radius: number;
  holo?: boolean;
}

const T = (t: Theme) => t;

export const THEMES: Theme[] = [
  T({
    id: 'midnight', name: 'Midnight Neon', desc: 'Black glass and electric purple. The original glow.', price: 0,
    bg: 'radial-gradient(1200px 800px at 20% -10%, #2b1257 0%, transparent 60%), radial-gradient(900px 700px at 110% 110%, #1d0b3d 0%, transparent 55%), #07040f',
    ambient: 'orbs', ambientColors: ['#7c3aed', '#c026d3', '#4f46e5'],
    board: 'rgba(20, 12, 40, 0.72)', boardBorder: 'rgba(167, 139, 250, 0.25)', cell: 'rgba(124, 58, 237, 0.10)',
    panel: 'rgba(28, 16, 54, 0.55)', panelBorder: 'rgba(167, 139, 250, 0.18)', text: '#f4efff', muted: '#a99cc9',
    accent: '#a855f7', accent2: '#22d3ee',
    palette: ['#2e2352', '#3c2c6e', '#5b21b6', '#6d28d9', '#7c3aed', '#8b5cf6', '#a855f7', '#c026d3', '#d946ef', '#e879f9', '#f0abfc', '#ffffff'],
    darkText: '#1b0b38', lightText: '#f5f0ff', glowStrength: 0.9, particles: ['#a855f7', '#e879f9', '#22d3ee', '#ffffff'], radius: 14
  }),
  T({
    id: 'cyberpunk', name: 'Cyberpunk', desc: 'Hot pink, laser blue and digital rain over a city that never sleeps.', price: 500,
    bg: 'linear-gradient(160deg, #0a0420 0%, #170630 45%, #04121f 100%)',
    ambient: 'rain', ambientColors: ['#ff2a6d', '#05d9e8', '#d1f7ff'],
    board: 'rgba(8, 6, 28, 0.78)', boardBorder: 'rgba(5, 217, 232, 0.45)', cell: 'rgba(255, 42, 109, 0.08)',
    panel: 'rgba(12, 8, 36, 0.6)', panelBorder: 'rgba(255, 42, 109, 0.3)', text: '#e8fbff', muted: '#8fb6c8',
    accent: '#ff2a6d', accent2: '#05d9e8',
    palette: ['#1b2550', '#22356f', '#0ea5e9', '#06b6d4', '#3b82f6', '#6366f1', '#ec4899', '#f43f5e', '#ff2a6d', '#d946ef', '#05d9e8', '#fef08a'],
    darkText: '#0a0420', lightText: '#ffffff', glowStrength: 1, particles: ['#ff2a6d', '#05d9e8', '#fef08a'], radius: 6
  }),
  T({
    id: 'arctic', name: 'Arctic', desc: 'Frosted glass, crisp ice blues and drifting snow.', price: 750, light: true,
    bg: 'linear-gradient(180deg, #dff1fb 0%, #b9dcf2 55%, #8fbfe0 100%)',
    ambient: 'snow', ambientColors: ['#ffffff', '#e0f2fe'],
    board: 'rgba(255, 255, 255, 0.35)', boardBorder: 'rgba(255, 255, 255, 0.8)', cell: 'rgba(255, 255, 255, 0.45)',
    panel: 'rgba(255, 255, 255, 0.45)', panelBorder: 'rgba(255, 255, 255, 0.85)', text: '#0c2a43', muted: '#41657f',
    accent: '#0284c7', accent2: '#6366f1',
    palette: ['#f3fafe', '#ddf0fb', '#a5d8f3', '#7cc4ec', '#4fa9e0', '#2b8bd1', '#1d6fb8', '#1e40af', '#0ea5e9', '#22d3ee', '#818cf8', '#0f172a'],
    darkText: '#123049', lightText: '#ffffff', glowStrength: 0.45, particles: ['#ffffff', '#7dd3fc', '#bae6fd'], radius: 16
  }),
  T({
    id: 'inferno', name: 'Inferno', desc: 'Molten tiles, scorched stone and rising embers.', price: 1000,
    bg: 'radial-gradient(900px 600px at 50% 120%, #7c1d06 0%, transparent 60%), linear-gradient(180deg, #120604 0%, #1c0805 100%)',
    ambient: 'embers', ambientColors: ['#f97316', '#fbbf24', '#ef4444'],
    board: 'rgba(30, 10, 6, 0.78)', boardBorder: 'rgba(249, 115, 22, 0.35)', cell: 'rgba(249, 115, 22, 0.08)',
    panel: 'rgba(40, 12, 6, 0.6)', panelBorder: 'rgba(249, 115, 22, 0.25)', text: '#fff3e6', muted: '#d2a48a',
    accent: '#f97316', accent2: '#fde047',
    palette: ['#3d1d14', '#53241a', '#9a3412', '#c2410c', '#ea580c', '#f97316', '#fb923c', '#ef4444', '#dc2626', '#f59e0b', '#fde047', '#fff7ed'],
    darkText: '#2a0d03', lightText: '#fff7ed', glowStrength: 1, particles: ['#f97316', '#fbbf24', '#ef4444', '#fde047'], radius: 12
  }),
  T({
    id: 'emerald', name: 'Emerald', desc: 'Deep forest greens and drifting fireflies.', price: 1000,
    bg: 'radial-gradient(1000px 700px at 80% -10%, #0b3b2a 0%, transparent 60%), linear-gradient(180deg, #03140d 0%, #06180f 100%)',
    ambient: 'fireflies', ambientColors: ['#bef264', '#4ade80', '#fef08a'],
    board: 'rgba(5, 28, 19, 0.75)', boardBorder: 'rgba(52, 211, 153, 0.3)', cell: 'rgba(16, 185, 129, 0.09)',
    panel: 'rgba(6, 34, 22, 0.6)', panelBorder: 'rgba(52, 211, 153, 0.2)', text: '#ecfdf5', muted: '#8fbfa8',
    accent: '#10b981', accent2: '#a3e635',
    palette: ['#143326', '#1a4232', '#065f46', '#047857', '#059669', '#10b981', '#34d399', '#22c55e', '#84cc16', '#a3e635', '#d9f99d', '#ecfdf5'],
    darkText: '#052e1c', lightText: '#f0fdf4', glowStrength: 0.75, particles: ['#34d399', '#a3e635', '#fef08a'], radius: 18
  }),
  T({
    id: 'galaxy', name: 'Galaxy', desc: 'Nebula gradients, twinkling stars and cosmic tiles.', price: 2000, requires: { level: 5 },
    bg: 'radial-gradient(800px 500px at 15% 20%, rgba(124,58,237,0.35) 0%, transparent 60%), radial-gradient(700px 600px at 85% 80%, rgba(14,165,233,0.25) 0%, transparent 60%), radial-gradient(600px 400px at 60% 10%, rgba(219,39,119,0.25) 0%, transparent 60%), #03020a',
    ambient: 'stars', ambientColors: ['#ffffff', '#c4b5fd', '#93c5fd'],
    board: 'rgba(10, 8, 30, 0.65)', boardBorder: 'rgba(147, 197, 253, 0.28)', cell: 'rgba(129, 140, 248, 0.09)',
    panel: 'rgba(14, 10, 40, 0.55)', panelBorder: 'rgba(147, 197, 253, 0.2)', text: '#eef2ff', muted: '#a5b4fc',
    accent: '#818cf8', accent2: '#f472b6',
    palette: ['#211c4d', '#2a2466', '#3730a3', '#4f46e5', '#7c3aed', '#9333ea', '#c026d3', '#db2777', '#38bdf8', '#22d3ee', '#f0abfc', '#ffffff'],
    darkText: '#110a33', lightText: '#ffffff', glowStrength: 0.95, particles: ['#ffffff', '#a78bfa', '#38bdf8', '#f472b6'], radius: 50
  }),
  T({
    id: 'synthwave', name: 'Synthwave', desc: 'Retro sunsets, chrome grids and 80s neon.', price: 2500, requires: { level: 8 },
    bg: 'linear-gradient(180deg, #120428 0%, #2b0a4a 45%, #5b0f5e 75%, #8a1a5c 100%)',
    ambient: 'synth', ambientColors: ['#f472b6', '#22d3ee', '#facc15'],
    board: 'rgba(28, 6, 52, 0.72)', boardBorder: 'rgba(244, 114, 182, 0.45)', cell: 'rgba(236, 72, 153, 0.10)',
    panel: 'rgba(36, 8, 60, 0.6)', panelBorder: 'rgba(244, 114, 182, 0.3)', text: '#fff0fb', muted: '#d6a6d8',
    accent: '#f472b6', accent2: '#22d3ee',
    palette: ['#3a2160', '#4a2574', '#7e22ce', '#a21caf', '#db2777', '#f43f5e', '#fb7185', '#f97316', '#facc15', '#22d3ee', '#f0abfc', '#ffffff'],
    darkText: '#2a0838', lightText: '#ffffff', glowStrength: 1, particles: ['#f472b6', '#22d3ee', '#facc15'], radius: 8
  }),
  T({
    id: 'goldrush', name: 'Gold Rush', desc: 'Black lacquer, brushed gold and glittering dust.', price: 5000, requires: { achievement: 'tile_1024' },
    bg: 'radial-gradient(900px 600px at 50% -20%, #3a2a0c 0%, transparent 60%), linear-gradient(180deg, #0b0906 0%, #0f0c08 100%)',
    ambient: 'sparkles', ambientColors: ['#facc15', '#fde68a', '#d4a017'],
    board: 'rgba(18, 15, 10, 0.85)', boardBorder: 'rgba(212, 160, 23, 0.55)', cell: 'rgba(212, 160, 23, 0.07)',
    panel: 'rgba(24, 20, 12, 0.7)', panelBorder: 'rgba(212, 160, 23, 0.35)', text: '#fdf6e3', muted: '#c4ad7a',
    accent: '#eab308', accent2: '#fde68a',
    palette: ['#24201b', '#2f2a22', '#57432a', '#78591f', '#a16207', '#ca8a04', '#d4a017', '#eab308', '#facc15', '#fde68a', '#fef3c7', '#ffffff'],
    darkText: '#2b1d03', lightText: '#f5dc8f', glowStrength: 0.8, particles: ['#facc15', '#fde68a', '#ffffff'], radius: 10
  }),
  T({
    id: 'minimal', name: 'Minimal', desc: 'Paper, ink and nothing extra. Calm focus.', price: 300, light: true,
    bg: '#f4f2ed',
    ambient: 'none', ambientColors: [],
    board: '#e4e0d7', boardBorder: 'rgba(0,0,0,0.06)', cell: '#ece9e2',
    panel: 'rgba(255,255,255,0.75)', panelBorder: 'rgba(0,0,0,0.07)', text: '#1c1917', muted: '#78716c',
    accent: '#1c1917', accent2: '#e11d48',
    palette: ['#fbfaf7', '#f1eee6', '#d6d3cb', '#a8a29e', '#78716c', '#57534e', '#44403c', '#292524', '#1c1917', '#0c0a09', '#e11d48', '#2563eb'],
    darkText: '#1c1917', lightText: '#fafaf9', glowStrength: 0, particles: ['#1c1917', '#78716c', '#e11d48'], radius: 10
  }),
  T({
    id: 'holo', name: 'Holographic', desc: 'Iridescent foil tiles with shifting rainbow reflections.', price: 8000, requires: { level: 15 }, holo: true,
    bg: 'linear-gradient(135deg, #1a1033 0%, #0f1a33 50%, #2a0f33 100%)',
    ambient: 'prism', ambientColors: ['#f0abfc', '#93c5fd', '#86efac', '#fcd34d'],
    board: 'rgba(255, 255, 255, 0.06)', boardBorder: 'rgba(255, 255, 255, 0.35)', cell: 'rgba(255, 255, 255, 0.06)',
    panel: 'rgba(255, 255, 255, 0.07)', panelBorder: 'rgba(255, 255, 255, 0.2)', text: '#ffffff', muted: '#c7c3e8',
    accent: '#f0abfc', accent2: '#67e8f9',
    palette: ['#c7d2fe', '#a5b4fc', '#f0abfc', '#f9a8d4', '#fda4af', '#fcd34d', '#86efac', '#5eead4', '#67e8f9', '#93c5fd', '#c4b5fd', '#ffffff'],
    darkText: '#1e1b4b', lightText: '#ffffff', glowStrength: 0.85, particles: ['#f0abfc', '#67e8f9', '#86efac', '#fcd34d'], radius: 16
  })
  ,
  T({
    id: 'sakura', name: 'Sakura', desc: 'Soft blossom pink with falling petals and calm morning light.', price: 900, light: true,
    bg: 'linear-gradient(180deg, #fff1f5 0%, #ffd9e6 55%, #f9b8d0 100%)',
    ambient: 'petals', ambientColors: ['#fb7ba6', '#ffc2d6', '#ffffff'],
    board: 'rgba(255, 255, 255, 0.45)', boardBorder: 'rgba(251, 123, 166, 0.5)', cell: 'rgba(251, 123, 166, 0.14)',
    panel: 'rgba(255, 255, 255, 0.55)', panelBorder: 'rgba(251, 123, 166, 0.4)', text: '#4a1230', muted: '#8f5470',
    accent: '#e11d74', accent2: '#8b5cf6',
    palette: ['#fff7fa', '#ffe4ec', '#ffc2d6', '#ff9fbf', '#fb7ba6', '#f2578c', '#e11d74', '#be185d', '#9d174d', '#a78bfa', '#8b5cf6', '#4a1230'],
    darkText: '#4a1230', lightText: '#ffffff', glowStrength: 0.4, particles: ['#fb7ba6', '#ffc2d6', '#ffffff', '#a78bfa'], radius: 20
  }),
  T({
    id: 'deepsea', name: 'Deep Sea', desc: 'Bioluminescent teal tides and rising bubbles.', price: 1200,
    bg: 'radial-gradient(900px 700px at 50% 120%, #07566b 0%, transparent 60%), linear-gradient(180deg, #021a2b 0%, #02101d 100%)',
    ambient: 'bubbles', ambientColors: ['#67e8f9', '#a5f3fc', '#5eead4'],
    board: 'rgba(2, 24, 40, 0.72)', boardBorder: 'rgba(34, 211, 238, 0.35)', cell: 'rgba(34, 211, 238, 0.08)',
    panel: 'rgba(4, 30, 48, 0.6)', panelBorder: 'rgba(34, 211, 238, 0.22)', text: '#e6fbff', muted: '#85b8c6',
    accent: '#06b6d4', accent2: '#5eead4',
    palette: ['#0d3550', '#10476a', '#0e7490', '#0891b2', '#06b6d4', '#22d3ee', '#2dd4bf', '#14b8a6', '#38bdf8', '#818cf8', '#a5f3fc', '#ecfeff'],
    darkText: '#032433', lightText: '#ecfeff', glowStrength: 0.9, particles: ['#67e8f9', '#5eead4', '#ffffff'], radius: 22
  }),
  T({
    id: 'matrix', name: 'Matrix', desc: 'Falling green code on pure black. Wake up.', price: 1500, requires: { level: 4 },
    bg: 'radial-gradient(900px 600px at 50% 0%, #052e16 0%, transparent 60%), #000503',
    ambient: 'matrix', ambientColors: ['#22c55e', '#4ade80', '#16a34a'],
    board: 'rgba(0, 12, 4, 0.82)', boardBorder: 'rgba(34, 197, 94, 0.5)', cell: 'rgba(34, 197, 94, 0.07)',
    panel: 'rgba(0, 16, 6, 0.7)', panelBorder: 'rgba(34, 197, 94, 0.3)', text: '#c8ffd9', muted: '#58a672',
    accent: '#22c55e', accent2: '#bef264',
    palette: ['#06220f', '#0a3318', '#14532d', '#166534', '#15803d', '#16a34a', '#22c55e', '#4ade80', '#86efac', '#bef264', '#d9f99d', '#f7fee7'],
    darkText: '#02140a', lightText: '#eaffef', glowStrength: 1, particles: ['#22c55e', '#4ade80', '#d9f99d'], radius: 4
  }),
  T({
    id: 'aurora', name: 'Aurora', desc: 'Ribbons of green and violet light over a polar night.', price: 2200, requires: { level: 7 },
    bg: 'linear-gradient(180deg, #020617 0%, #07122e 55%, #0b1b3a 100%)',
    ambient: 'aurora', ambientColors: ['#34d399', '#818cf8', '#22d3ee', '#c084fc'],
    board: 'rgba(5, 12, 36, 0.7)', boardBorder: 'rgba(52, 211, 153, 0.35)', cell: 'rgba(129, 140, 248, 0.09)',
    panel: 'rgba(8, 16, 44, 0.58)', panelBorder: 'rgba(129, 140, 248, 0.25)', text: '#eef7ff', muted: '#9db4d6',
    accent: '#34d399', accent2: '#a78bfa',
    palette: ['#14204a', '#1b2c63', '#1e3a8a', '#0f766e', '#059669', '#10b981', '#34d399', '#22d3ee', '#818cf8', '#a78bfa', '#c084fc', '#f0fdfa'],
    darkText: '#04132b', lightText: '#f0fdfa', glowStrength: 0.95, particles: ['#34d399', '#a78bfa', '#22d3ee', '#ffffff'], radius: 16
  }),
  T({
    id: 'candypop', name: 'Candy Pop', desc: 'Bubblegum, mint and lemon. Pure sugar rush.', price: 600, light: true,
    bg: 'linear-gradient(135deg, #fff0fb 0%, #e0f7ff 50%, #fff8d6 100%)',
    ambient: 'sparkles', ambientColors: ['#ff6fb5', '#38bdf8', '#facc15', '#a3e635'],
    board: 'rgba(255, 255, 255, 0.55)', boardBorder: 'rgba(255, 111, 181, 0.45)', cell: 'rgba(255, 111, 181, 0.12)',
    panel: 'rgba(255, 255, 255, 0.65)', panelBorder: 'rgba(56, 189, 248, 0.4)', text: '#2d1b4e', muted: '#7a6a99',
    accent: '#ec4899', accent2: '#06b6d4',
    palette: ['#fff5fb', '#ffe0f1', '#ffc2e2', '#ff9fd0', '#ff6fb5', '#f472b6', '#c084fc', '#818cf8', '#38bdf8', '#34d399', '#facc15', '#2d1b4e'],
    darkText: '#2d1b4e', lightText: '#ffffff', glowStrength: 0.35, particles: ['#ff6fb5', '#38bdf8', '#facc15', '#a3e635'], radius: 28
  }),
  T({
    id: 'sunset', name: 'Sunset Drive', desc: 'Warm dusk gradients, amber haze and drifting light.', price: 1800, requires: { level: 10 },
    bg: 'linear-gradient(180deg, #1a0b2e 0%, #4a1942 35%, #c2410c 78%, #f59e0b 100%)',
    ambient: 'orbs', ambientColors: ['#fb7185', '#f59e0b', '#c026d3'],
    board: 'rgba(30, 8, 36, 0.7)', boardBorder: 'rgba(251, 146, 60, 0.45)', cell: 'rgba(251, 146, 60, 0.1)',
    panel: 'rgba(40, 10, 40, 0.58)', panelBorder: 'rgba(251, 146, 60, 0.3)', text: '#fff4e8', muted: '#e8b9a3',
    accent: '#fb923c', accent2: '#f472b6',
    palette: ['#4a2250', '#5e2a5a', '#9d174d', '#be185d', '#e11d48', '#f43f5e', '#fb7185', '#f97316', '#fb923c', '#f59e0b', '#fcd34d', '#fff7ed'],
    darkText: '#2b0a2e', lightText: '#fff7ed', glowStrength: 0.9, particles: ['#fb923c', '#f472b6', '#fcd34d', '#ffffff'], radius: 14
  })
];

export const themeById = (id: string) => THEMES.find((t) => t.id === id) ?? THEMES[0];

export const tileIndex = (value: number) => Math.max(0, Math.min(11, Math.log2(value) - 1));

export function tileColors(theme: Theme, value: number) {
  const i = tileIndex(value);
  const base = theme.palette[i];
  const lum = luminance(base);
  return {
    base,
    gradient: `linear-gradient(145deg, ${shade(base, 0.18)} 0%, ${base} 55%, ${shade(base, -0.22)} 100%)`,
    text: lum > 0.42 ? theme.darkText : theme.lightText,
    glow: base,
    glowAmount: theme.glowStrength * Math.min(1, i / 9)
  };
}
