import { useSyncExternalStore } from 'react';
import { Save, defaultSave, sanitize } from './save';
import type { Note } from './progression';

const KEY = '2048u:save';
const BAK = '2048u:save:bak';

function safeGet(k: string): string | null {
  try { return localStorage.getItem(k); } catch { return null; }
}
function safeSet(k: string, v: string): boolean {
  try { localStorage.setItem(k, v); return true; } catch { return false; }
}

function load(): Save {
  for (const k of [KEY, BAK]) {
    const raw = safeGet(k);
    if (!raw) continue;
    try { return sanitize(JSON.parse(raw)); } catch { /* try backup */ }
  }
  return defaultSave();
}

let save: Save = load();
const listeners = new Set<() => void>();
let timer: ReturnType<typeof setTimeout> | null = null;
let lastPersistOk = true;

function persist() {
  timer = null;
  const json = JSON.stringify(save);
  const prev = safeGet(KEY);
  if (prev && prev !== json) safeSet(BAK, prev);
  lastPersistOk = safeSet(KEY, json);
}

export const store = {
  get: () => save,
  set(next: Save) {
    if (next === save) return;
    save = next;
    listeners.forEach((l) => l());
    if (!timer) timer = setTimeout(persist, 250);
  },
  update(fn: (s: Save) => Save) { store.set(fn(save)); },
  subscribe(l: () => void) { listeners.add(l); return () => { listeners.delete(l); }; },
  flush() { if (timer) { clearTimeout(timer); persist(); } },
  reset() { save = defaultSave(); persist(); listeners.forEach((l) => l()); },
  persistOk: () => lastPersistOk
};

if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', () => store.flush());
  // another tab/window saved: adopt its state so the two don't overwrite each other's progress
  window.addEventListener('storage', (e) => {
    if (e.key !== KEY || !e.newValue) return;
    try {
      const next = sanitize(JSON.parse(e.newValue));
      if (timer) { clearTimeout(timer); timer = null; }
      save = next;
      listeners.forEach((l) => l());
    } catch { /* ignore malformed */ }
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) store.flush(); });
}

export function useSave(): Save {
  return useSyncExternalStore(store.subscribe, store.get, store.get);
}

// ---------- notifications (toasts) ----------
export interface Toast extends Note { key: number }
let toastId = 1;
const toastListeners = new Set<(t: Toast) => void>();
export function notify(notes: Note[]) {
  for (const n of notes) { const t = { ...n, key: toastId++ }; toastListeners.forEach((l) => l(t)); }
}
export function onToast(l: (t: Toast) => void) { toastListeners.add(l); return () => { toastListeners.delete(l); }; }

// ---------- in-progress game slots ----------
const GAME_KEY = (k: string) => `2048u:game:${k}`;
export function saveGame(key: string, data: unknown) { safeSet(GAME_KEY(key), JSON.stringify(data)); }
export function loadGame<T>(key: string): T | null {
  const raw = safeGet(GAME_KEY(key));
  if (!raw) return null;
  try { return JSON.parse(raw) as T; } catch { return null; }
}
export function clearGame(key: string) { try { localStorage.removeItem(GAME_KEY(key)); } catch { /* ignore */ } }
