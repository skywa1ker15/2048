import type { MergeFx } from '../data/effects';

interface P {
  x: number; y: number; vx: number; vy: number;
  life: number; max: number; size: number; color: string;
  shape: 'dot' | 'square' | 'star' | 'coin' | 'ring' | 'glow' | 'flame' | 'confetti' | 'slice';
  g: number; drag: number; rot: number; vr: number;
  orbit?: { cx: number; cy: number; r: number; a: number; va: number };
  grow?: number;
}
interface Bolt { pts: Array<[number, number]>; life: number; max: number; color: string; width: number }

const rand = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T,>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)];
const MAX_PARTICLES = 900;

class FxEngine {
  private canvas: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private ps: P[] = [];
  private bolts: Bolt[] = [];
  private raf = 0;
  private last = 0;
  private dpr = 1;
  additive = true;
  /** prefers-reduced-motion: skip full-screen celebrations and tone down bursts */
  reducedMotion = false;

  attach(c: HTMLCanvasElement | null) {
    this.canvas = c;
    this.ctx = c ? c.getContext('2d') : null;
    this.resize();
  }
  resize() {
    if (!this.canvas) return;
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    // size from the element itself (inset:0 fixed box) so canvas pixels map 1:1 to client coordinates
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    this.canvas.width = Math.floor(w * this.dpr);
    this.canvas.height = Math.floor(h * this.dpr);
  }
  clear() { this.ps = []; this.bolts = []; }

  private add(p: Partial<P> & Pick<P, 'x' | 'y'>) {
    if (this.ps.length >= MAX_PARTICLES) return;
    this.ps.push({ vx: 0, vy: 0, life: 0, max: 0.6, size: 3, color: '#fff', shape: 'dot', g: 0, drag: 0.9, rot: 0, vr: 0, ...p });
  }

  private kick() {
    if (!this.raf && this.ctx) { this.last = performance.now(); this.raf = requestAnimationFrame(this.loop); }
  }

  /** Merge effect at a tile centre. size = tile size in CSS px. intensity 0..1.6 */
  emit(kind: MergeFx, x: number, y: number, size: number, colors: string[], intensity: number, value: number) {
    if (!this.ctx || intensity <= 0) return;
    const scale = intensity * (0.6 + Math.min(1.4, Math.log2(value) / 8));
    const n = (base: number) => Math.max(2, Math.round(base * scale));
    switch (kind) {
      case 'glow':
        this.add({ x, y, shape: 'glow', size: size * 0.6, grow: size * 1.4, max: 0.45, color: colors[0] });
        for (let i = 0; i < n(4); i++) this.spark(x, y, colors, 140, 0.4, 2);
        break;
      case 'burst':
        for (let i = 0; i < n(16); i++) this.spark(x, y, colors, rand(120, 340), rand(0.45, 0.8), rand(2, 4.5), 420);
        this.add({ x, y, shape: 'glow', size: size * 0.4, grow: size, max: 0.25, color: colors[0] });
        break;
      case 'lightning': {
        const bolts = Math.max(2, Math.round(3 * scale));
        for (let i = 0; i < bolts; i++) {
          const a = rand(0, Math.PI * 2);
          this.bolt(x, y, x + Math.cos(a) * size * rand(0.9, 1.6), y + Math.sin(a) * size * rand(0.9, 1.6), pick(['#e0f2fe', '#7dd3fc', '#a5b4fc', colors[0]]));
        }
        this.add({ x, y, shape: 'glow', size: size * 0.5, grow: size * 0.8, max: 0.2, color: '#bae6fd' });
        for (let i = 0; i < n(8); i++) this.spark(x, y, ['#e0f2fe', '#38bdf8', '#ffffff'], rand(200, 420), 0.35, 2);
        break;
      }
      case 'fire':
        for (let i = 0; i < n(22); i++) this.add({ x: x + rand(-size / 3, size / 3), y: y + rand(-size / 4, size / 4), vx: rand(-40, 40), vy: rand(-260, -90), shape: 'flame', size: rand(6, 14), max: rand(0.5, 0.9), color: pick(['#fde047', '#fb923c', '#f97316', '#ef4444']), drag: 0.96, g: -60 });
        for (let i = 0; i < n(8); i++) this.spark(x, y, ['#fbbf24', '#f97316'], rand(80, 220), rand(0.8, 1.3), 1.8, -120);
        break;
      case 'shockwave':
        this.add({ x, y, shape: 'ring', size: size * 0.3, grow: size * 1.9, max: 0.5, color: colors[0] });
        this.add({ x, y, shape: 'ring', size: size * 0.2, grow: size * 1.2, max: 0.4, color: '#ffffff' });
        for (let i = 0; i < n(10); i++) this.spark(x, y, colors, rand(260, 420), 0.4, 2.2);
        break;
      case 'rainbow':
        for (let i = 0; i < n(26); i++) {
          const a = (i / n(26)) * Math.PI * 2;
          const sp = rand(150, 300);
          this.add({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, vr: 6, shape: 'star', size: rand(3, 6), max: rand(0.6, 0.9), color: `hsl(${(i * 360) / n(26)},95%,65%)`, drag: 0.92 });
        }
        break;
      case 'glitch':
        for (let i = 0; i < n(14); i++) this.add({ x: x + rand(-size / 2, size / 2), y: y + rand(-size / 2, size / 2), vx: rand(-60, 60) * 4, vy: 0, shape: 'slice', size: rand(size * 0.15, size * 0.6), max: rand(0.12, 0.3), color: pick(['#ff004c', '#00e5ff', '#ffffff', '#39ff14']), drag: 0.5 });
        for (let i = 0; i < n(10); i++) this.add({ x: x + rand(-size / 2, size / 2), y: y + rand(-size / 2, size / 2), shape: 'square', size: rand(3, 7), max: rand(0.15, 0.4), color: pick(['#ff004c', '#00e5ff', '#ffffff']), drag: 0.5 });
        break;
      case 'cosmic':
        for (let i = 0; i < n(26); i++) {
          const a = rand(0, Math.PI * 2);
          this.add({ x, y, shape: i % 3 ? 'dot' : 'star', size: rand(1.5, 3.5), max: rand(0.6, 0.9), color: pick(['#c4b5fd', '#818cf8', '#f0abfc', '#ffffff', '#38bdf8']), orbit: { cx: x, cy: y, r: size * rand(0.7, 1.3), a, va: rand(5, 9) } });
        }
        this.add({ x, y, shape: 'glow', size: size * 0.2, grow: size * 0.9, max: 0.55, color: '#a78bfa' });
        break;
      case 'confetti':
        for (let i = 0; i < n(22); i++) this.add({ x, y, vx: rand(-260, 260), vy: rand(-420, -140), shape: 'confetti', size: rand(5, 9), max: rand(0.9, 1.4), color: pick(['#f472b6', '#38bdf8', '#facc15', '#a3e635', '#c084fc', '#ffffff']), g: 900, drag: 0.985, rot: rand(0, 6), vr: rand(-12, 12) });
        break;
      case 'pixel':
        for (let i = 0; i < n(24); i++) this.add({ x: x + rand(-size / 3, size / 3), y: y + rand(-size / 3, size / 3), vx: rand(-140, 140), vy: rand(-220, -20), shape: 'square', size: rand(4, 9), max: rand(0.5, 1), color: pick(colors), g: 1100, drag: 0.98 });
        break;
      case 'ice':
        this.add({ x, y, shape: 'ring', size: size * 0.25, grow: size * 1.6, max: 0.45, color: '#bae6fd' });
        for (let i = 0; i < n(14); i++) this.spark(x, y, ['#e0f2fe', '#7dd3fc', '#ffffff'], rand(100, 300), rand(0.5, 0.9), rand(3, 5.5), 160, 'star');
        this.add({ x, y, shape: 'glow', size: size * 0.4, grow: size, max: 0.3, color: '#7dd3fc' });
        break;
      case 'vortex':
        for (let i = 0; i < n(30); i++) {
          const a = (i / n(30)) * Math.PI * 2;
          this.add({ x, y, shape: i % 4 ? 'dot' : 'star', size: rand(2, 4), max: rand(0.6, 1), color: pick(colors), orbit: { cx: x, cy: y, r: size * rand(0.5, 1.8) * (1 + (i % 3) * 0.2), a, va: rand(-14, -8) } });
        }
        this.add({ x, y, shape: 'glow', size: size * 0.2, grow: size * 0.8, max: 0.4, color: colors[0] });
        break;
      case 'golden':
        for (let i = 0; i < n(12); i++) this.add({ x, y, vx: rand(-200, 200), vy: rand(-380, -160), shape: 'coin', size: rand(5, 8), max: rand(0.8, 1.2), color: '#facc15', g: 900, drag: 0.99, vr: rand(-10, 10) });
        for (let i = 0; i < n(14); i++) this.spark(x, y, ['#fde68a', '#facc15', '#ffffff'], rand(80, 260), rand(0.5, 0.9), 2.5, 0, 'star');
        break;
    }
    this.kick();
  }

  private spark(x: number, y: number, colors: string[], speed: number, life: number, size: number, g = 0, shape: P['shape'] = 'dot') {
    const a = rand(0, Math.PI * 2);
    this.add({ x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, max: life, size, color: pick(colors), g, drag: 0.9, shape, vr: 4 });
  }

  private bolt(x1: number, y1: number, x2: number, y2: number, color: string) {
    const pts: Array<[number, number]> = [[x1, y1]];
    const segs = 7;
    const len = Math.hypot(x2 - x1, y2 - y1);
    for (let i = 1; i < segs; i++) {
      const t = i / segs;
      const nx = -(y2 - y1) / len, ny = (x2 - x1) / len;
      const off = rand(-1, 1) * len * 0.12;
      pts.push([x1 + (x2 - x1) * t + nx * off, y1 + (y2 - y1) * t + ny * off]);
    }
    pts.push([x2, y2]);
    this.bolts.push({ pts, life: 0, max: 0.28, color, width: rand(1.5, 3) });
  }

  confetti(colors: string[], count = 120) {
    if (!this.ctx || count <= 0 || this.reducedMotion) return;
    const w = this.canvas?.clientWidth || window.innerWidth;
    for (let i = 0; i < count; i++) this.add({ x: rand(0, w), y: rand(-80, -10), vx: rand(-60, 60), vy: rand(80, 260), shape: 'confetti', size: rand(5, 9), max: rand(2.2, 3.6), color: pick(colors), g: 120, drag: 0.995, rot: rand(0, 6), vr: rand(-8, 8) });
    this.kick();
  }

  fountain(x: number, y: number, colors: string[], count = 40) {
    if (!this.ctx || count <= 0 || this.reducedMotion) return;
    for (let i = 0; i < count; i++) this.add({ x, y, vx: rand(-260, 260), vy: rand(-700, -300), shape: i % 4 ? 'confetti' : 'star', size: rand(4, 8), max: rand(1.2, 2), color: pick(colors), g: 900, drag: 0.99, rot: rand(0, 6), vr: rand(-10, 10) });
    this.kick();
  }

  coins(x: number, y: number, count = 14) {
    if (!this.ctx || this.reducedMotion) return;
    for (let i = 0; i < count; i++) this.add({ x, y, vx: rand(-220, 220), vy: rand(-520, -200), shape: 'coin', size: rand(6, 9), max: rand(0.9, 1.3), color: '#facc15', g: 1100, drag: 0.99, vr: rand(-10, 10) });
    this.kick();
  }

  private loop = (now: number) => {
    const ctx = this.ctx;
    if (!ctx || !this.canvas) { this.raf = 0; return; }
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.globalCompositeOperation = this.additive ? 'lighter' : 'source-over';

    const alive: P[] = [];
    for (const p of this.ps) {
      p.life += dt;
      if (p.life >= p.max) continue;
      alive.push(p);
      const k = p.life / p.max;
      if (p.orbit) {
        const o = p.orbit;
        o.a += o.va * dt;
        const r = o.r * (1 - k);
        p.x = o.cx + Math.cos(o.a) * r;
        p.y = o.cy + Math.sin(o.a) * r;
      } else {
        const d = Math.pow(p.drag, dt * 60);
        p.vx *= d; p.vy = p.vy * d + p.g * dt;
        p.x += p.vx * dt; p.y += p.vy * dt;
      }
      p.rot += p.vr * dt;
      const alpha = p.shape === 'confetti' ? Math.min(1, (1 - k) * 3) : 1 - k;
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.fillStyle = p.color;
      ctx.strokeStyle = p.color;
      switch (p.shape) {
        case 'dot': ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (1 - k * 0.5), 0, Math.PI * 2); ctx.fill(); break;
        case 'square': ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size); break;
        case 'slice': ctx.fillRect(p.x - p.size / 2, p.y, p.size, 3); break;
        case 'flame': {
          const s = p.size * (1 - k * 0.7);
          const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, s);
          g.addColorStop(0, p.color); g.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, s, 0, Math.PI * 2); ctx.fill(); break;
        }
        case 'glow': {
          const s = p.size + (p.grow ?? 0) * k;
          const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, s);
          g.addColorStop(0, p.color); g.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.globalAlpha = (1 - k) * 0.7; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, s, 0, Math.PI * 2); ctx.fill(); break;
        }
        case 'ring': {
          const s = p.size + (p.grow ?? 0) * (1 - Math.pow(1 - k, 2));
          ctx.lineWidth = 4 * (1 - k) + 0.5; ctx.beginPath(); ctx.arc(p.x, p.y, s, 0, Math.PI * 2); ctx.stroke(); break;
        }
        case 'star': this.star(ctx, p.x, p.y, p.size * (1 - k * 0.4), p.rot); break;
        case 'coin': {
          ctx.save(); ctx.translate(p.x, p.y); ctx.scale(Math.abs(Math.cos(p.rot)) + 0.15, 1);
          ctx.beginPath(); ctx.arc(0, 0, p.size, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#a16207'; ctx.beginPath(); ctx.arc(0, 0, p.size * 0.55, 0, Math.PI * 2); ctx.fill();
          ctx.restore(); break;
        }
        case 'confetti': {
          ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.scale(1, Math.cos(p.rot * 1.7));
          ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2); ctx.restore(); break;
        }
      }
    }
    this.ps = alive;

    const bolts: Bolt[] = [];
    for (const b of this.bolts) {
      b.life += dt;
      if (b.life >= b.max) continue;
      bolts.push(b);
      ctx.globalAlpha = Math.random() > 0.25 ? 1 - b.life / b.max : 0.2;
      ctx.strokeStyle = b.color; ctx.lineWidth = b.width; ctx.lineJoin = 'round';
      ctx.shadowColor = b.color; ctx.shadowBlur = 12;
      ctx.beginPath(); b.pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke();
      ctx.shadowBlur = 0;
    }
    this.bolts = bolts;
    ctx.globalAlpha = 1;

    if (this.ps.length || this.bolts.length) this.raf = requestAnimationFrame(this.loop);
    else { this.raf = 0; ctx.clearRect(0, 0, this.canvas.width, this.canvas.height); }
  };

  private star(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, rot: number) {
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const rr = i % 2 ? r * 0.4 : r;
      const a = rot + (i * Math.PI) / 4;
      if (i) ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); else ctx.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    ctx.closePath(); ctx.fill();
  }
}

export const fx = new FxEngine();
