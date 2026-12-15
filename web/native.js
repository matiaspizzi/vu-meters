// Bridge with the Android app: native code measures the audio and only the levels arrive here.
// The app calls window.VU; App.tsx is the other side of this file.
const bridge = window.ReactNativeWebView || null;
export const inApp = !!bridge;

let on = false, at = 0, pending = null;
const latest = [-90, -90];

const tell = msg => bridge.postMessage(JSON.stringify(msg));
export const isNativeOpen = () => on;

export function connectApp({ onMode, onPermissions, onStopped }) {
  window.VU = {
    levels(l, r) { latest[0] = l; latest[1] = r; at = performance.now(); },
    mode: onMode,
    permissions: onPermissions,
    started(result) { pending?.(result); pending = null; },
    stopped() { on = false; onStopped(); }
  };
  if (bridge) tell({ type: 'ready' });
}

/** Asks the app to measure 'mic', 'system' or 'both'. Throws an Error whose message is meant for the user. */
export async function openNative(kind) {
  const result = await new Promise(done => { pending = done; tell({ type: 'start', kind }); });
  if (!result.ok) throw new Error(result.error || 'The audio input could not be opened.');
  on = true;
}

export function readNative(level, now) {
  const live = now - at < 400;
  level[0] = live ? latest[0] : -90; level[1] = live ? latest[1] : -90;
}
