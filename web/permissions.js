// Permission strip at the bottom of the start screen, with the real state of each one.
import { isOpen } from './audio.js';
import { inApp } from './native.js';

const $ = id => document.getElementById(id);
const TEXT = inApp ? {
  'p-mic': { granted: 'Granted.', prompt: 'Requested upon selecting an input.', denied: 'Blocked. Enable it in the system settings.' },
  'p-sys': { prompt: 'Requested on each use.' },
  'p-fs': { granted: 'Active. The screen remains on.' }
} : {
  'p-mic': { granted: 'Granted.', prompt: 'Requested upon selecting this input.', denied: 'Blocked. Enable it in the site settings.', none: 'Not available in this browser.' },
  'p-sys': { prompt: 'Requested on each use.', none: 'Not available in this browser.' },
  'p-fs': { granted: 'Available. No authorization required.', none: 'Not available in this browser.' }
};
const set = (id, state) => { $(id).dataset.state = state; $(id).querySelector('dd').textContent = TEXT[id][state]; };

let appMic = 'prompt', micPerm = null;
export function setAppPermissions({ mic }) { appMic = mic || 'prompt'; showPermissions(); }

export async function showPermissions() {
  if (inApp) { set('p-mic', appMic); set('p-sys', 'prompt'); set('p-fs', 'granted'); return; }
  const md = navigator.mediaDevices, root = document.documentElement;
  set('p-sys', md && md.getDisplayMedia ? 'prompt' : 'none');
  set('p-fs', root.requestFullscreen || root.webkitRequestFullscreen ? 'granted' : 'none');
  if (!md) return set('p-mic', 'none');
  try {
    if (!micPerm) { micPerm = await navigator.permissions.query({ name: 'microphone' }); micPerm.onchange = showPermissions; }
    set('p-mic', micPerm.state);
  } catch { set('p-mic', isOpen() ? 'granted' : 'prompt'); }      // browsers that do not report this permission
}
