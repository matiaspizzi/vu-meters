// Page: controls, start screen and animation loop.
// URL options, meant for building skins: ?skin=<id> shows that one, ?demo feeds synthetic audio, ?level=-20 or ?level=-20,-3 holds the needles still.
import SKINS from 'virtual:skins';
import { openAudio, readAudio, readWave } from './audio.js';
import { createMeter } from './meter.js';
import { connectApp, inApp, isNativeOpen, openNative, readNative } from './native.js';
import { setAppPermissions, showPermissions } from './permissions.js';

const $ = id => document.getElementById(id);
const url = new URLSearchParams(location.search);
const demo = url.has('demo');
const still = url.has('level') ? url.get('level').split(',').map(Number) : null;
const started = () => $('start').style.display === 'none';
const hideStart = () => { $('start').style.display = 'none'; };

/* ---------- skin ---------- */
const skinList = $('skin');
SKINS.forEach(s => skinList.add(new Option(s.name, s.id)));
const byId = id => SKINS.find(s => s.id === id);
const saved = localStorage.getItem('vu-skin');
const OLD_POSITIONS = ['yamaha-m5000-silver', 'yamaha-m5000-black', 'technics-se-a1000', 'mcintosh-mc7270', 'sony-ta-n77es',
  'accuphase-p-4500', 'nagra-modulometer', 'pioneer-spec-2', 'revox-b77', 'led-bars'];      // older versions saved a number; this list never changes
let skin = byId(url.get('skin')) ?? byId(saved) ?? byId(OLD_POSITIONS[saved]) ?? SKINS[0];
if (url.has('skin') && !byId(url.get('skin'))) console.warn(`There is no skin "${url.get('skin')}". Available: ${SKINS.map(s => s.id).join(', ')}`);
skinList.value = skin.id;
skinList.onchange = () => { skin = byId(skinList.value); localStorage.setItem('vu-skin', skin.id); skinList.blur(); };

/* ---------- sensitivity, one per input ---------- */
const gain = $('gain');
const GAIN = { mic: 12, system: 4, both: 4 };      // system audio arrives much louder than the microphone
let gainKind = 'mic';
function useGain(kind) {
  gainKind = kind;
  gain.value = localStorage.getItem('vu-gain-' + kind) ?? (kind === 'mic' ? localStorage.getItem('vu-gain') : null) ?? GAIN[kind];
}
useGain('mic');
gain.oninput = () => localStorage.setItem('vu-gain-' + gainKind, gain.value);

/* ---------- input ---------- */
const input = $('input');
input.value = localStorage.getItem('vu-input') || 'mic';
async function start(kind) {
  $('msg').textContent = '';
  try {
    await (inApp ? openNative(kind) : openAudio(kind, () => { input.value = ''; }));
  } catch (e) {
    $('msg').textContent = e.message;
    return false;
  }
  useGain(kind); hideStart();
  input.value = kind; localStorage.setItem('vu-input', kind);
  wake();
  return true;
}
[['go-mic', 'mic'], ['go-sys', 'system'], ['go-both', 'both']].forEach(([id, kind]) => {
  $(id).onclick = async e => {
    const key = e.currentTarget; if (key.getAttribute('aria-busy') === 'true') return;
    key.setAttribute('aria-busy', 'true');      // the key stays pressed, with its pilot light on, while the browser asks
    try { await start(kind); } finally { key.removeAttribute('aria-busy'); showPermissions(); }
  };
});
input.onchange = async () => {
  const kind = input.value, previous = localStorage.getItem('vu-input') || 'mic';
  if (kind && !(await start(kind))) { input.value = previous; hideStart(); }
};

/* ---------- full screen ---------- */
const root = document.documentElement, fsButton = $('fs');
const enterFS = root.requestFullscreen || root.webkitRequestFullscreen, exitFS = document.exitFullscreen || document.webkitExitFullscreen;
const isFS = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
function toggleFS() { if (inApp) return; isFS() ? exitFS.call(document) : enterFS.call(root); }
if (!enterFS || inApp) fsButton.style.display = 'none';      // the app already fills the screen
fsButton.onclick = () => { toggleFS(); fsButton.blur(); };
['fullscreenchange', 'webkitfullscreenchange'].forEach(e => document.addEventListener(e, () => { fsButton.textContent = isFS() ? 'Exit full screen' : 'Full screen'; }));
addEventListener('keydown', e => { if (e.key === 'f' || e.key === 'F') toggleFS(); });
$('cv').addEventListener('dblclick', toggleFS);

/* ---------- control bar, hidden when idle ---------- */
let idle;
function wake() {
  $('bar').classList.remove('hide'); document.body.classList.remove('idle');
  clearTimeout(idle);
  idle = setTimeout(() => { if (started()) { $('bar').classList.add('hide'); document.body.classList.add('idle'); } }, 3000);
}
['mousemove', 'mousedown', 'touchstart', 'keydown'].forEach(e => addEventListener(e, wake, { passive: true }));
wake();

/* ---------- start ---------- */
const mode = $('mode');
connectApp({
  onMode: m => { mode.textContent = { stereo: 'Stereo', output: 'Mono' }[m] ?? ''; },
  onPermissions: setAppPermissions,
  onStopped: () => { input.value = ''; mode.textContent = ''; }
});
showPermissions();
if (inApp) {
  $('intro').textContent = 'Select the audio source to be measured. Android will request the corresponding authorization.';
  $('d-sys').textContent = 'Measures the audio playing on this device. Android will request authorization to capture it.';
  $('d-mic').textContent = 'Measures ambient sound through the microphone of this device.';
}
if (demo || still) hideStart();

const level = [-90, -90];
function readDemo(now) {
  const t = now / 1000, swell = (phase, speed) => Math.max(0, Math.sin(t * 1.3 + phase)) * (.5 + .5 * Math.sin(t * speed));
  level[0] = -62 + 48 * swell(0, 5.1) + 6 * Math.sin(t * 17);
  level[1] = -62 + 46 * swell(.6, 4.3);
}

const meter = createMeter($('cv'));
let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);      // first, so that a skin that fails does not stop the others
  const dt = Math.max(0, Math.min(.1, (now - last) / 1000)); last = now;
  let live = false;      // whether real samples arrived; otherwise the meter makes up a wave from the level
  if (still) meter.place([still[0], still[1] ?? still[0]]);
  else {
    if (demo) readDemo(now);
    else if (isNativeOpen()) readNative(level, now);
    else { readAudio(level); live = readWave(meter.wave, 10 ** (gain.value / 20)); }
    meter.move(skin, level.map(l => l + +gain.value), dt, now);
  }
  meter.draw(skin, live);
}
requestAnimationFrame(frame);
