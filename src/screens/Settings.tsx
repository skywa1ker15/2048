import { useRef, useState } from 'react';
import { Volume2, Music, VolumeX, Vibrate, Trash2, Info } from 'lucide-react';
import { TopBar, SettingRow, Slider, Toggle, Segmented, Btn, Confirm } from '../components/ui';
import { store, useSave } from '../state/store';
import type { Settings as S } from '../state/save';

export function SettingsScreen({ onBack }: { onBack: () => void }) {
  const save = useSave();
  const s = save.settings;
  const set = (patch: Partial<S>) => store.update((x) => ({ ...x, settings: { ...x.settings, ...patch } }));
  const [step, setStep] = useState(0);
  const step2At = useRef(0);
  return (
    <div className="screen">
      <TopBar title="Settings" onBack={onBack} />
      <div className="section-head"><h3>Audio</h3></div>
      <div className="panel settings-list">
        <SettingRow label="Mute all" hint="Silences everything"><Toggle label="Mute all" value={s.muted} onChange={(v) => set({ muted: v })} /></SettingRow>
        <SettingRow label="Master volume" hint={`${Math.round(s.master * 100)}%`}><Slider label="Master volume" value={s.master} onChange={(v) => set({ master: v })} /></SettingRow>
        <SettingRow label="Sound effects"><div className="row gap-s"><Volume2 size={16} /><Toggle label="Sound effects" value={s.sfxOn} onChange={(v) => set({ sfxOn: v })} /></div></SettingRow>
        <SettingRow label="Effects volume" hint={`${Math.round(s.sfxVolume * 100)}%`}><Slider label="Effects volume" value={s.sfxVolume} onChange={(v) => set({ sfxVolume: v })} /></SettingRow>
        <SettingRow label="Music"><div className="row gap-s">{s.musicOn ? <Music size={16} /> : <VolumeX size={16} />}<Toggle label="Music" value={s.musicOn} onChange={(v) => set({ musicOn: v })} /></div></SettingRow>
        <SettingRow label="Music volume" hint={`${Math.round(s.musicVolume * 100)}%`}><Slider label="Music volume" value={s.musicVolume} onChange={(v) => set({ musicVolume: v })} /></SettingRow>
      </div>
      <div className="section-head"><h3>Visuals & feel</h3></div>
      <div className="panel settings-list">
        <SettingRow label="Particle intensity"><Segmented value={s.particles} onChange={(v) => set({ particles: v })} options={[{ value: 0, label: 'Off' }, { value: 1, label: 'Low' }, { value: 2, label: 'Med' }, { value: 3, label: 'High' }]} /></SettingRow>
        <SettingRow label="Background effects"><Segmented value={s.bgFx} onChange={(v) => set({ bgFx: v })} options={[{ value: 0, label: 'Off' }, { value: 1, label: 'Subtle' }, { value: 2, label: 'Full' }]} /></SettingRow>
        <SettingRow label="Screen shake"><Toggle label="Screen shake" value={s.shake} onChange={(v) => set({ shake: v })} /></SettingRow>
        <SettingRow label="Reduced motion" hint="Auto follows your device"><Segmented value={s.reducedMotion} onChange={(v) => set({ reducedMotion: v })} options={[{ value: 'auto', label: 'Auto' }, { value: 'on', label: 'On' }, { value: 'off', label: 'Off' }]} /></SettingRow>
        <SettingRow label="Haptics" hint="Vibration on supported phones"><div className="row gap-s"><Vibrate size={16} /><Toggle label="Haptics" value={s.haptics} onChange={(v) => set({ haptics: v })} /></div></SettingRow>
      </div>
      <div className="section-head"><h3>Data</h3></div>
      <div className="panel settings-list">
        <SettingRow label="Reset all progress" hint="Coins, unlocks, stats and achievements"><Btn variant="danger" onClick={() => setStep(1)}><Trash2 size={16} /> Reset</Btn></SettingRow>
        <div className="about"><Info size={14} /> 2048: UNLOCKED v1.0 · Progress is saved on this device only. Works offline. No accounts, ads or tracking.</div>
      </div>
      <Confirm open={step === 1} title="Reset everything?" body="This permanently deletes your coins, themes, effects, achievements and statistics." confirm="Continue" variant="danger" onCancel={() => setStep(0)} onConfirm={() => { step2At.current = performance.now(); setStep(2); }} />
      <Confirm open={step === 2} title="Are you absolutely sure?" body="This cannot be undone." confirm="Delete my progress" variant="danger" onCancel={() => setStep(0)} onConfirm={() => {
        if (performance.now() - step2At.current < 500) return; // ignore a double-tap carried over from step 1
        try { Object.keys(localStorage).filter((k) => k.startsWith('2048u:')).forEach((k) => localStorage.removeItem(k)); } catch { /* ignore */ }
        store.reset(); setStep(0);
      }} />
    </div>
  );
}
