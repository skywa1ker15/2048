import type { Settings } from '../state/save';

/**
 * Fully synthesized audio (Web Audio API) — no external assets, so everything is original and offline.
 */
class SoundEngine {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private sfx!: GainNode;
  private music!: GainNode;
  private settings: Settings | null = null;
  private musicTimer: ReturnType<typeof setInterval> | null = null;
  private nextNoteTime = 0;
  private step = 0;
  private noise: AudioBuffer | null = null;

  /** Must be called from a user gesture at least once. */
  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.sfx = this.ctx.createGain();
      this.music = this.ctx.createGain();
      const comp = this.ctx.createDynamicsCompressor();
      this.sfx.connect(this.master);
      this.music.connect(this.master);
      this.master.connect(comp);
      comp.connect(this.ctx.destination);
      const len = this.ctx.sampleRate * 0.5;
      this.noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = this.noise.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      if (this.settings) this.apply(this.settings);
    }
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
  }

  apply(s: Settings) {
    this.settings = s;
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.master.gain.setTargetAtTime(s.muted ? 0 : s.master, t, 0.05);
    this.sfx.gain.setTargetAtTime(s.sfxOn ? s.sfxVolume : 0, t, 0.05);
    this.music.gain.setTargetAtTime(s.musicOn ? s.musicVolume * 0.35 : 0, t, 0.3);
    if (s.musicOn && !s.muted) this.startMusic(); else this.stopMusic();
  }

  suspend(hidden: boolean) {
    if (!this.ctx) return;
    if (hidden) this.ctx.suspend().catch(() => {}); else this.ctx.resume().catch(() => {});
  }

  private ok() {
    return !!this.ctx && !!this.settings && !this.settings.muted && this.settings.sfxOn && this.ctx.state === 'running';
  }

  private tone(freq: number, dur: number, opts: { type?: OscillatorType; vol?: number; delay?: number; slide?: number; attack?: number; dest?: AudioNode } = {}) {
    const ctx = this.ctx!;
    const t = ctx.currentTime + (opts.delay ?? 0);
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = opts.type ?? 'sine';
    o.frequency.setValueAtTime(freq, t);
    if (opts.slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq * opts.slide), t + dur);
    const v = opts.vol ?? 0.2;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + (opts.attack ?? 0.005));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(opts.dest ?? this.sfx);
    o.start(t); o.stop(t + dur + 0.02);
  }

  private noiseBurst(dur: number, vol: number, freq: number, delay = 0) {
    const ctx = this.ctx!;
    const t = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 1.2;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(this.sfx);
    src.start(t); src.stop(t + dur);
  }

  move() { if (this.ok()) { this.noiseBurst(0.06, 0.08, 1800); this.tone(220, 0.05, { type: 'triangle', vol: 0.04, slide: 0.7 }); } }

  merge(value: number) {
    if (!this.ok()) return;
    const n = Math.log2(value);
    const scale = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28];
    const f = 261.63 * Math.pow(2, scale[Math.min(scale.length - 1, n - 1)] / 12);
    this.tone(f, 0.18, { type: 'sine', vol: 0.16 });
    this.tone(f * 2, 0.12, { type: 'triangle', vol: 0.05, delay: 0.01 });
  }

  bigMerge(value: number) {
    if (!this.ok()) return;
    this.merge(value);
    this.tone(55, 0.5, { type: 'sine', vol: 0.35, slide: 0.5 });
    this.noiseBurst(0.35, 0.12, 400);
    [523.25, 659.25, 783.99].forEach((f, i) => this.tone(f, 0.45, { type: 'triangle', vol: 0.07, delay: 0.05 + i * 0.03 }));
  }

  coin() { if (this.ok()) { this.tone(987.77, 0.08, { type: 'square', vol: 0.05 }); this.tone(1318.5, 0.22, { type: 'square', vol: 0.05, delay: 0.07 }); } }
  click() { if (this.ok()) this.tone(660, 0.05, { type: 'triangle', vol: 0.06 }); }
  error() { if (this.ok()) { this.tone(180, 0.15, { type: 'sawtooth', vol: 0.06 }); this.tone(140, 0.2, { type: 'sawtooth', vol: 0.06, delay: 0.1 }); } }
  achievement() { if (this.ok()) [659.25, 830.61, 987.77, 1318.5].forEach((f, i) => this.tone(f, 0.35, { type: 'triangle', vol: 0.1, delay: i * 0.08 })); }
  levelUp() { if (this.ok()) [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => this.tone(f, 0.4, { type: 'square', vol: 0.06, delay: i * 0.07 })); }
  victory() {
    if (!this.ok()) return;
    const seq = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5, 1318.5];
    seq.forEach((f, i) => this.tone(f, 0.5, { type: 'triangle', vol: 0.12, delay: i * 0.12 }));
    this.tone(130.81, 1.4, { type: 'sine', vol: 0.25, delay: 0 });
  }
  gameOver() { if (this.ok()) [392, 349.23, 311.13, 261.63].forEach((f, i) => this.tone(f, 0.45, { type: 'triangle', vol: 0.1, delay: i * 0.15 })); }

  // ---- generative ambient music ----
  private startMusic() {
    if (!this.ctx || this.musicTimer) return;
    this.nextNoteTime = this.ctx.currentTime + 0.1;
    this.musicTimer = setInterval(() => this.schedule(), 100);
  }
  private stopMusic() {
    if (this.musicTimer) { clearInterval(this.musicTimer); this.musicTimer = null; }
  }
  private schedule() {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running') return;
    const beat = 60 / 92 / 2; // eighth notes at 92bpm
    const chords = [[57, 60, 64, 69], [53, 57, 60, 65], [48, 52, 55, 60], [55, 59, 62, 67]]; // Am F C G
    const midi = (m: number) => 440 * Math.pow(2, (m - 69) / 12);
    while (this.nextNoteTime < ctx.currentTime + 0.3) {
      const t = this.nextNoteTime - ctx.currentTime;
      const bar = Math.floor(this.step / 16) % chords.length;
      const chord = chords[bar];
      const s = this.step % 16;
      if (s === 0) {
        chord.forEach((n) => this.tone(midi(n), beat * 16, { type: 'sine', vol: 0.05, delay: t, attack: 0.8, dest: this.music }));
        this.tone(midi(chord[0] - 12), beat * 8, { type: 'triangle', vol: 0.08, delay: t, attack: 0.05, dest: this.music });
      }
      if (s === 8) this.tone(midi(chord[0] - 12), beat * 8, { type: 'triangle', vol: 0.06, delay: t, attack: 0.05, dest: this.music });
      const arp = [0, 2, 1, 3, 2, 1, 3, 0];
      if (s % 2 === 0) this.tone(midi(chord[arp[(s / 2) % 8]] + 12), beat * 1.6, { type: 'triangle', vol: 0.025, delay: t, dest: this.music });
      this.nextNoteTime += beat;
      this.step++;
    }
  }
}

export const sound = new SoundEngine();

export function haptic(ms: number | number[], enabled: boolean) {
  if (!enabled) return;
  try { navigator.vibrate?.(ms); } catch { /* unsupported */ }
}
