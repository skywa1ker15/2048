import type { Ambient } from '../data/themes';

interface A { x: number; y: number; vx: number; vy: number; s: number; c: string; ph: number; a: number }
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T,>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)];

const COUNTS: Record<Ambient, number> = { orbs: 6, rain: 60, snow: 90, embers: 60, fireflies: 34, stars: 160, synth: 70, sparkles: 70, none: 0, prism: 10, petals: 34, bubbles: 28, matrix: 26, aurora: 4 };

/** Lightweight ambient background renderer. Runs at ~30fps and pauses when the tab is hidden. */
export class AmbientRenderer {
  private ctx: CanvasRenderingContext2D;
  private items: A[] = [];
  private raf = 0;
  private last = 0;
  private acc = 0;
  private w = 0;
  private h = 0;
  private shooting: { x: number; y: number; vx: number; vy: number; life: number } | null = null;

  constructor(private canvas: HTMLCanvasElement, private type: Ambient, private colors: string[], density: number, private animate: boolean) {
    this.ctx = canvas.getContext('2d')!;
    this.resize();
    const n = Math.round(COUNTS[type] * density * Math.min(1.4, (this.w * this.h) / (1280 * 800) + 0.4));
    for (let i = 0; i < n; i++) this.items.push(this.spawn(true));
    if (animate) this.start(); else this.draw(0);
  }

  resize() {
    const dpr = Math.min(1.5, window.devicePixelRatio || 1);
    this.w = window.innerWidth; this.h = window.innerHeight;
    this.canvas.width = Math.floor(this.w * dpr); this.canvas.height = Math.floor(this.h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (!this.animate) this.draw(0);
  }

  private spawn(initial: boolean): A {
    const w = this.w, h = this.h, c = pick(this.colors.length ? this.colors : ['#fff']);
    const base: A = { x: rand(0, w), y: rand(0, h), vx: 0, vy: 0, s: 2, c, ph: rand(0, 6.28), a: 1 };
    switch (this.type) {
      case 'orbs': return { ...base, s: rand(120, 280), vx: rand(-12, 12), vy: rand(-10, 10), a: rand(0.12, 0.22) };
      case 'rain': return { ...base, y: initial ? rand(0, h) : rand(-200, -20), vy: rand(380, 900), s: rand(20, 80), a: rand(0.15, 0.45) };
      case 'snow': return { ...base, y: initial ? rand(0, h) : -10, vy: rand(20, 60), vx: rand(-10, 10), s: rand(1.2, 3.6), a: rand(0.5, 0.95) };
      case 'embers': return { ...base, y: initial ? rand(0, h) : h + 10, vy: -rand(25, 80), vx: rand(-12, 12), s: rand(1, 3), a: rand(0.4, 1) };
      case 'fireflies': return { ...base, vx: rand(-15, 15), vy: rand(-15, 15), s: rand(1.5, 3), a: 1 };
      case 'stars': case 'synth': return { ...base, y: this.type === 'synth' ? rand(0, h * 0.55) : base.y, s: rand(0.4, 1.6), a: rand(0.3, 1), vx: this.type === 'stars' ? rand(1, 4) : 0 };
      case 'sparkles': return { ...base, vy: -rand(4, 14), vx: rand(-5, 5), s: rand(0.8, 2.4), a: rand(0.3, 1) };
      case 'prism': return { ...base, s: rand(80, 180), vx: rand(-14, 14), vy: rand(-12, 12), a: 0.14, ph: rand(0, 360) };
      case 'petals': return { ...base, y: initial ? rand(0, h) : -20, vy: rand(30, 70), vx: rand(-14, 14), s: rand(4, 8), a: rand(0.55, 0.95) };
      case 'bubbles': return { ...base, y: initial ? rand(0, h) : h + 20, vy: -rand(18, 60), vx: rand(-6, 6), s: rand(3, 14), a: rand(0.3, 0.7) };
      case 'matrix': return { ...base, x: Math.floor(rand(0, w) / 18) * 18, y: initial ? rand(-h, h) : rand(-300, -20), vy: rand(110, 300), s: rand(12, 17), a: rand(0.5, 1) };
      case 'aurora': return { ...base, y: h * rand(0.12, 0.42), s: rand(160, 280), ph: rand(0, 6.28), a: rand(0.32, 0.5) };
      default: return base;
    }
  }

  private start() {
    const tick = (now: number) => {
      this.raf = requestAnimationFrame(tick);
      if (document.hidden) { this.last = now; return; }
      const dt = Math.min(0.1, (now - (this.last || now)) / 1000);
      this.last = now;
      this.acc += dt;
      if (this.acc < 1 / 30) return;
      const step = this.acc; this.acc = 0;
      this.update(step);
      this.draw(now / 1000);
    };
    this.raf = requestAnimationFrame(tick);
  }

  destroy() { cancelAnimationFrame(this.raf); }

  private update(dt: number) {
    const { w, h } = this;
    for (let i = 0; i < this.items.length; i++) {
      const p = this.items[i];
      p.ph += dt;
      switch (this.type) {
        case 'orbs': case 'prism':
          p.x += p.vx * dt; p.y += p.vy * dt;
          if (p.x < -p.s) p.x = w + p.s; if (p.x > w + p.s) p.x = -p.s;
          if (p.y < -p.s) p.y = h + p.s; if (p.y > h + p.s) p.y = -p.s;
          p.ph += dt * 20; break;
        case 'fireflies':
          p.vx += rand(-30, 30) * dt; p.vy += rand(-30, 30) * dt;
          p.vx = Math.max(-20, Math.min(20, p.vx)); p.vy = Math.max(-20, Math.min(20, p.vy));
          p.x = (p.x + p.vx * dt + w) % w; p.y = (p.y + p.vy * dt + h) % h; break;
        case 'stars':
          p.x += p.vx * dt; if (p.x > w) p.x = 0; break;
        case 'synth': break;
        default:
          p.x += (p.vx + (this.type === 'snow' ? Math.sin(p.ph) * 12 : 0)) * dt;
          p.y += p.vy * dt;
          if (p.y > h + 100 || p.y < -100 || p.x < -20 || p.x > w + 20) this.items[i] = this.spawn(false);
          if (this.type === 'sparkles' && p.y < -5) { p.y = h + 5; }
      }
    }
    if (this.type === 'stars' || this.type === 'synth') {
      if (!this.shooting && Math.random() < dt * 0.08) this.shooting = { x: rand(0, w), y: rand(0, h * 0.4), vx: rand(500, 800) * (Math.random() < 0.5 ? -1 : 1), vy: rand(200, 350), life: 0 };
      if (this.shooting) { const s = this.shooting; s.x += s.vx * dt; s.y += s.vy * dt; s.life += dt; if (s.life > 0.9) this.shooting = null; }
    }
  }

  private draw(t: number) {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.w, this.h);
    for (const p of this.items) {
      switch (this.type) {
        case 'orbs': case 'prism': {
          const c = this.type === 'prism' ? `hsla(${(p.ph + t * 15) % 360},90%,70%,` : null;
          const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.s);
          if (c) { g.addColorStop(0, c + p.a + ')'); g.addColorStop(1, c + '0)'); }
          else { ctx.globalAlpha = p.a; g.addColorStop(0, p.c); g.addColorStop(1, 'rgba(0,0,0,0)'); }
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, p.s, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1; break;
        }
        case 'rain': {
          const g = ctx.createLinearGradient(p.x, p.y - p.s, p.x, p.y);
          g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, p.c);
          ctx.globalAlpha = p.a; ctx.strokeStyle = g; ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.moveTo(p.x, p.y - p.s); ctx.lineTo(p.x, p.y); ctx.stroke(); break;
        }
        case 'embers': case 'fireflies': case 'sparkles': {
          const flick = this.type === 'fireflies' ? (Math.sin(p.ph * 2) + 1) / 2 : this.type === 'sparkles' ? (Math.sin(p.ph * 3) + 1) / 2 : 0.6 + Math.random() * 0.4;
          ctx.globalAlpha = p.a * flick;
          ctx.fillStyle = p.c; ctx.shadowColor = p.c; ctx.shadowBlur = this.type === 'sparkles' ? 6 : 10;
          ctx.beginPath(); ctx.arc(p.x, p.y, p.s, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0; break;
        }
        case 'petals': {
          ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.ph * 0.8); ctx.scale(1, 0.55 + Math.abs(Math.sin(p.ph * 1.3)) * 0.45);
          ctx.globalAlpha = p.a; ctx.fillStyle = p.c; ctx.beginPath(); ctx.ellipse(0, 0, p.s, p.s * 0.55, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore(); break;
        }
        case 'bubbles': {
          const wob = 1 + Math.sin(p.ph * 2) * 0.05;
          ctx.globalAlpha = p.a * 0.8; ctx.strokeStyle = p.c; ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.ellipse(p.x, p.y, p.s * wob, p.s / wob, 0, 0, Math.PI * 2); ctx.stroke();
          ctx.globalAlpha = p.a * 0.5; ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(p.x - p.s * 0.35, p.y - p.s * 0.35, Math.max(1, p.s * 0.18), 0, Math.PI * 2); ctx.fill(); break;
        }
        case 'matrix': {
          ctx.font = `${p.s}px ui-monospace, Menlo, Consolas, monospace`;
          const row = Math.floor(p.y / p.s);
          for (let k = 0; k < 9; k++) {
            const y = p.y - k * p.s;
            const ch = String.fromCharCode(0x30a0 + ((Math.floor(p.x) * 31 + (row - k) * 17) % 96));
            ctx.globalAlpha = p.a * (k === 0 ? 1 : Math.max(0, 0.75 - k * 0.09));
            ctx.fillStyle = k === 0 ? '#d9ffe0' : p.c; ctx.fillText(ch, p.x, y);
          }
          break;
        }
        case 'aurora': {
          const base = p.y, amp = 46, band = p.s;
          const g = ctx.createLinearGradient(0, base - amp, 0, base + band);
          g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.25, p.c); g.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.globalAlpha = p.a * (0.7 + Math.sin(p.ph * 0.9) * 0.3); ctx.fillStyle = g;
          ctx.beginPath(); ctx.moveTo(0, base + band);
          for (let x = 0; x <= this.w + 24; x += 24) ctx.lineTo(x, base + Math.sin(x * 0.0035 + p.ph * 0.7) * amp + Math.sin(x * 0.009 + p.ph * 1.3) * amp * 0.4);
          ctx.lineTo(this.w + 24, base + band); ctx.closePath(); ctx.fill(); break;
        }
        default: {
          const tw = this.type === 'snow' ? 1 : (Math.sin(p.ph * 1.5) + 1) / 2 * 0.7 + 0.3;
          ctx.globalAlpha = p.a * tw; ctx.fillStyle = p.c;
          ctx.beginPath(); ctx.arc(p.x, p.y, p.s, 0, Math.PI * 2); ctx.fill();
        }
      }
    }
    if (this.shooting) {
      const s = this.shooting;
      const g = ctx.createLinearGradient(s.x - s.vx * 0.15, s.y - s.vy * 0.15, s.x, s.y);
      g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,255,255,0.9)');
      ctx.globalAlpha = 1 - s.life / 0.9; ctx.strokeStyle = g; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(s.x - s.vx * 0.15, s.y - s.vy * 0.15); ctx.lineTo(s.x, s.y); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
}
