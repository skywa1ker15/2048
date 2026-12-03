import { useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Coins, Eye, Lock, Sparkles } from 'lucide-react';
import { TopBar, Btn, Confirm, Modal, fmt, Segmented, SettingRow, Slider, Toggle } from '../components/ui';
import { Swatch } from '../components/MiniBoard';
import { Board, tileVisual } from '../components/Board';
import { THEMES, Theme, themeById } from '../data/themes';
import { EFFECTS, EffectItem, MergeFx } from '../data/effects';
import { store, useSave, notify } from '../state/store';
import { equip, lockReason, purchase, ShopKind } from '../state/progression';
import { sound } from '../audio/sound';
import { fx } from '../fx/particles';
import type { Tile } from '../game/engine';
import { useReducedMotion } from '../components/hooks';

const SAMPLE: Tile[] = [2, 4, 8, 16, 32, 64, 128, 256, 512, 1024, 2048, 4096].map((v, i) => ({ id: i + 1, value: v, row: Math.floor(i / 4), col: i % 4 }));

function useShop() {
  const [confirm, setConfirm] = useState<{ kind: ShopKind; id: string; name: string; price: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const buy = () => {
    if (!confirm) return;
    const r = purchase(store.get(), confirm.kind, confirm.id);
    if (!r.ok && r.error === 'Already owned') { setConfirm(null); return; } // double-tap on Buy
    if (!r.ok) { sound.error(); setError(r.error ?? 'Purchase failed'); setConfirm(null); return; }
    store.set(equip(r.save, confirm.kind, confirm.id));
    notify(r.notes);
    sound.coin();
    const pill = document.getElementById('coin-pill')?.getBoundingClientRect();
    if (pill) fx.coins(pill.left + pill.width / 2, pill.top + pill.height / 2, 18);
    setConfirm(null);
  };
  return { confirm, setConfirm, error, setError, buy };
}

function ShopDialogs({ shop }: { shop: ReturnType<typeof useShop> }) {
  const save = useSave();
  return (
    <>
      <Confirm open={!!shop.confirm} title={`Unlock ${shop.confirm?.name ?? ''}?`} confirm={<><Coins size={16} /> Buy for {fmt(shop.confirm?.price ?? 0)}</>}
        body={<p>This will spend <b>{fmt(shop.confirm?.price ?? 0)}</b> coins. You have <b>{fmt(save.coins)}</b>. It will be equipped immediately.</p>}
        onCancel={() => shop.setConfirm(null)} onConfirm={shop.buy} />
      <Modal open={!!shop.error} onClose={() => shop.setError(null)} title="Can't unlock yet"><p className="confirm-body">{shop.error}</p><Btn onClick={() => shop.setError(null)}>OK</Btn></Modal>
    </>
  );
}

function PriceAction({ owned, equipped, lock, price, onBuy, onEquip }: { owned: boolean; equipped: boolean; lock: string | null; price: number; onBuy: () => void; onEquip: () => void }) {
  const save = useSave();
  if (equipped) return <Btn variant="soft" disabled><Check size={16} /> Equipped</Btn>;
  if (owned) return <Btn onClick={onEquip}>Equip</Btn>;
  if (lock) return <Btn variant="ghost" disabled title={lock}><Lock size={14} /> {lock}</Btn>;
  return <Btn variant="gold" onClick={onBuy} disabled={save.coins < price} title={save.coins < price ? 'Not enough coins' : undefined}><Coins size={15} /> {fmt(price)}</Btn>;
}

export function ThemeShop({ onBack }: { onBack: () => void }) {
  const save = useSave();
  const shop = useShop();
  const [preview, setPreview] = useState<Theme | null>(null);
  return (
    <div className="screen">
      <TopBar title="Theme Shop" onBack={onBack} />
      <div className="shop-grid">
        {THEMES.map((t, i) => {
          const owned = save.ownedThemes.includes(t.id);
          const lock = owned ? null : lockReason(save, t);
          return (
            <motion.div key={t.id} className={`shop-card ${save.theme === t.id ? 'equipped' : ''} ${lock ? 'locked' : ''}`} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}>
              <button className="shop-preview" onClick={() => setPreview(t)} aria-label={`Preview ${t.name}`}>
                <Swatch theme={t} tileStyle={save.tileStyle} />
                {lock && <div className="lock-overlay"><Lock size={20} /></div>}
                <span className="preview-chip"><Eye size={12} /> Preview</span>
              </button>
              <div className="shop-info">
                <div className="shop-name">{t.name}</div>
                <div className="shop-desc">{t.desc}</div>
              </div>
              <PriceAction owned={owned} equipped={save.theme === t.id} lock={lock} price={t.price}
                onEquip={() => store.update((s) => equip(s, 'theme', t.id))}
                onBuy={() => shop.setConfirm({ kind: 'theme', id: t.id, name: t.name, price: t.price })} />
            </motion.div>
          );
        })}
      </div>
      <ThemePreview theme={preview} onClose={() => setPreview(null)} onBuy={(t) => { setPreview(null); shop.setConfirm({ kind: 'theme', id: t.id, name: t.name, price: t.price }); }} />
      <ShopDialogs shop={shop} />
    </div>
  );
}

function ThemePreview({ theme, onClose, onBuy }: { theme: Theme | null; onClose: () => void; onBuy: (t: Theme) => void }) {
  const save = useSave();
  const rm = useReducedMotion();
  const holder = useRef<HTMLDivElement>(null);
  const t = theme ?? themeById(save.theme);
  const owned = save.ownedThemes.includes(t.id);
  const lock = owned ? null : lockReason(save, t);
  const demo = () => {
    const r = holder.current?.getBoundingClientRect();
    if (!r) return;
    fx.additive = !t.light;
    sound.merge(1024);
    fx.emit(store.get().mergeFx as MergeFx, r.left + r.width / 2, r.top + r.height / 2, r.width / 4, t.particles, 1.2, 1024);
  };
  return (
    <Modal open={!!theme} onClose={onClose} title={t.name} wide>
      <div className="theme-preview" style={{ background: t.bg, color: t.text }}>
        <div className="theme-preview-board" ref={holder} onClick={demo} style={{ ['--board' as string]: t.board, ['--board-border' as string]: t.boardBorder, ['--cell' as string]: t.cell }}>
          <Board tiles={SAMPLE} ghosts={[]} turn={0} theme={t} tileStyle={save.tileStyle} glow={save.settings.glow} reducedMotion={rm} />
        </div>
        <p style={{ color: t.muted }}>{t.desc} Tap the board to preview a merge.</p>
      </div>
      <div className="row gap">
        <Btn variant="ghost" onClick={onClose}>Close</Btn>
        {owned ? (save.theme === t.id ? <Btn variant="soft" disabled><Check size={16} /> Equipped</Btn> : <Btn onClick={() => { store.update((s) => equip(s, 'theme', t.id)); onClose(); }}>Equip</Btn>)
          : lock ? <Btn variant="ghost" disabled><Lock size={14} /> {lock}</Btn>
          : <Btn variant="gold" disabled={save.coins < t.price} onClick={() => onBuy(t)}><Coins size={15} /> Unlock · {fmt(t.price)}</Btn>}
      </div>
    </Modal>
  );
}

export function EffectsShop({ onBack }: { onBack: () => void }) {
  const save = useSave();
  const shop = useShop();
  const theme = themeById(save.theme);
  const [tab, setTab] = useState<'mergeFx' | 'tileStyle' | 'custom'>('mergeFx');
  const set = (patch: Partial<typeof save.settings>) => store.update((s) => ({ ...s, settings: { ...s.settings, ...patch } }));
  const items = EFFECTS.filter((e) => e.kind === tab);

  return (
    <div className="screen">
      <TopBar title="Effects & Customise" onBack={onBack} />
      <div className="tabs-wrap"><Segmented value={tab} onChange={setTab} options={[{ value: 'mergeFx', label: 'Merge FX' }, { value: 'tileStyle', label: 'Tile Style' }, { value: 'custom', label: 'Customise' }]} /></div>
      {tab === 'custom' ? (
        <div className="panel settings-list">
          <SettingRow label="Particle intensity" hint="Merge effects and celebrations"><Segmented value={save.settings.particles} onChange={(v) => set({ particles: v })} options={[{ value: 0, label: 'Off' }, { value: 1, label: 'Low' }, { value: 2, label: 'Med' }, { value: 3, label: 'High' }]} /></SettingRow>
          <SettingRow label="Background effects" hint="Animated theme ambience"><Segmented value={save.settings.bgFx} onChange={(v) => set({ bgFx: v })} options={[{ value: 0, label: 'Off' }, { value: 1, label: 'Subtle' }, { value: 2, label: 'Full' }]} /></SettingRow>
          <SettingRow label="Tile glow" hint={`${Math.round(save.settings.glow * 100)}%`}><Slider label="Tile glow" value={save.settings.glow} min={0} max={1.5} step={0.05} onChange={(v) => set({ glow: v })} /></SettingRow>
          <SettingRow label="Screen shake" hint="On big merges"><Toggle label="Screen shake" value={save.settings.shake} onChange={(v) => set({ shake: v })} /></SettingRow>
          <SettingRow label="Reduced motion" hint="Auto follows your device setting"><Segmented value={save.settings.reducedMotion} onChange={(v) => set({ reducedMotion: v })} options={[{ value: 'auto', label: 'Auto' }, { value: 'on', label: 'On' }, { value: 'off', label: 'Off' }]} /></SettingRow>
        </div>
      ) : (
        <div className="shop-grid">
          {items.map((e, i) => <EffectCard key={e.id} item={e} index={i} theme={theme} onBuy={() => shop.setConfirm({ kind: 'effect', id: e.id, name: e.name, price: e.price })} />)}
        </div>
      )}
      <ShopDialogs shop={shop} />
    </div>
  );
}

function EffectCard({ item, index, theme, onBuy }: { item: EffectItem; index: number; theme: Theme; onBuy: () => void }) {
  const save = useSave();
  const ref = useRef<HTMLDivElement>(null);
  const owned = save.ownedEffects.includes(item.id);
  const equipped = item.kind === 'mergeFx' ? save.mergeFx === item.id : save.tileStyle === item.id;
  const lock = owned ? null : lockReason(save, item);
  const [k, setK] = useState(0);
  const demo = () => {
    const r = ref.current?.getBoundingClientRect();
    if (!r) return;
    setK((x) => x + 1);
    sound.merge(512);
    if (item.kind === 'mergeFx') { fx.additive = !theme.light; fx.emit(item.id as MergeFx, r.left + r.width / 2, r.top + r.height / 2, r.width, theme.particles, Math.max(0.6, [0, 0.5, 1, 1.6][save.settings.particles]), 512); }
  };
  const size = 64;
  return (
    <motion.div className={`shop-card ${equipped ? 'equipped' : ''} ${lock ? 'locked' : ''}`} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.03 }}>
      <button className="shop-preview fx-preview" style={{ background: theme.bg }} onClick={demo} aria-label={`Preview ${item.name}`}>
        <div ref={ref} className={`board style-${item.kind === 'tileStyle' ? item.id : save.tileStyle} ${theme.holo ? 'holo' : ''}`} style={{ width: size, height: size, padding: 0, background: 'transparent', border: 0, boxShadow: 'none' }}>
          <div key={k} className={`tile-inner ${k ? 'anim-merge' : ''} ${k && item.id === 'glitch' ? 'glitch' : ''}`} style={{ ...tileVisual(theme, 512, item.kind === 'tileStyle' ? item.id : save.tileStyle, save.settings.glow, size), width: size, height: size }}><span>512</span></div>
        </div>
        <span className="preview-chip"><Sparkles size={12} /> Tap to preview</span>
        {lock && <div className="lock-overlay"><Lock size={20} /></div>}
      </button>
      <div className="shop-info">
        <div className="shop-name">{item.name}</div>
        <div className="shop-desc">{item.desc}</div>
      </div>
      <PriceAction owned={owned} equipped={equipped} lock={lock} price={item.price} onBuy={onBuy} onEquip={() => store.update((s) => equip(s, 'effect', item.id))} />
    </motion.div>
  );
}
