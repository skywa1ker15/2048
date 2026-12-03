/** Native (Capacitor/Android) integration. No-ops in the browser/PWA. */
type CapWindow = Window & { Capacitor?: { isNativePlatform?: () => boolean } };

export function isNative(): boolean {
  return !!(window as CapWindow).Capacitor?.isNativePlatform?.();
}

/**
 * Routes the Android hardware back button through the app.
 * `handle` returns true when it consumed the press (closed a dialog / left a screen);
 * otherwise the app is minimised instead of being killed (keeps the run resumable).
 */
export function initNativeBack(handle: () => boolean): () => void {
  if (!isNative()) return () => {};
  let remove: (() => void) | null = null;
  let cancelled = false;
  import('@capacitor/app').then(({ App }) => {
    App.addListener('backButton', () => { if (!handle()) App.minimizeApp(); }).then((h) => {
      if (cancelled) h.remove(); else remove = () => h.remove();
    });
  }).catch(() => {});
  return () => { cancelled = true; remove?.(); };
}
