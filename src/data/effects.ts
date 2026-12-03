export type EffectKind = 'tileStyle' | 'mergeFx';
export type TileStyle = 'solid' | 'glass' | 'neon' | 'candy';
export type MergeFx = 'glow' | 'burst' | 'lightning' | 'fire' | 'shockwave' | 'rainbow' | 'glitch' | 'cosmic' | 'golden';

export interface EffectItem {
  id: string;
  kind: EffectKind;
  name: string;
  desc: string;
  price: number;
  requires?: { level?: number; achievement?: string };
}

export const EFFECTS: EffectItem[] = [
  { id: 'solid', kind: 'tileStyle', name: 'Solid', desc: 'Rich gradient tiles with soft lighting.', price: 0 },
  { id: 'glass', kind: 'tileStyle', name: 'Glass', desc: 'Translucent frosted glass tiles.', price: 450 },
  { id: 'neon', kind: 'tileStyle', name: 'Neon Outline', desc: 'Dark tiles with glowing neon tubes.', price: 650 },
  { id: 'candy', kind: 'tileStyle', name: 'Candy 3D', desc: 'Glossy bevelled tiles with a satisfying depth.', price: 800, requires: { level: 3 } },

  { id: 'burst', kind: 'mergeFx', name: 'Particle Explosion', desc: 'A crisp burst of theme-coloured sparks.', price: 0 },
  { id: 'glow', kind: 'mergeFx', name: 'Neon Glow', desc: 'A clean pulse of light. Minimal and smooth.', price: 0 },
  { id: 'lightning', kind: 'mergeFx', name: 'Electric Lightning', desc: 'Forked bolts crackle across every merge.', price: 600 },
  { id: 'fire', kind: 'mergeFx', name: 'Fire Trails', desc: 'Flames and rising embers.', price: 700 },
  { id: 'shockwave', kind: 'mergeFx', name: 'Shockwave', desc: 'An expanding ring of force.', price: 750 },
  { id: 'rainbow', kind: 'mergeFx', name: 'Rainbow Merge', desc: 'A spiral of every colour.', price: 900 },
  { id: 'glitch', kind: 'mergeFx', name: 'Digital Glitch', desc: 'RGB split and corrupted pixels.', price: 1000 },
  { id: 'cosmic', kind: 'mergeFx', name: 'Cosmic Energy', desc: 'Orbiting stardust collapsing into the tile.', price: 1400, requires: { level: 6 } },
  { id: 'golden', kind: 'mergeFx', name: 'Golden Merge', desc: 'Gold coins and glitter. Pure luxury.', price: 2500, requires: { level: 10 } }
];

export const effectById = (id: string) => EFFECTS.find((e) => e.id === id);
