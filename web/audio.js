// Audio measured by the browser: microphone, system audio or both.
const RAW = { echoCancellation: false, noiseSuppression: false, autoGainControl: false };

let actx = null, analysers = [], bufs = [], streams = [];

const stopAll = list => list.forEach(s => s.getTracks().forEach(t => t.stop()));
export const isOpen = () => streams.length > 0;

/** Opens 'mic', 'system' or 'both'. Throws an Error whose message is meant for the user. `onEnded` runs if the source stops. */
export async function openAudio(kind, onEnded) {
  const md = navigator.mediaDevices;
  if (!md) throw new Error('The browser does not permit audio access from this address. A secure connection (https) or localhost is required.');
  const got = [];
  try {
    if (kind !== 'system') got.push(await md.getUserMedia({ audio: { ...RAW, channelCount: 2 } }));
    if (kind !== 'mic') {
      if (!md.getDisplayMedia) throw new Error('This browser does not support system audio capture.');
      got.push(await md.getDisplayMedia({ video: true, audio: { ...RAW }, systemAudio: 'include' }));
    }
  } catch (e) {
    stopAll(got);
    throw new Error(e.name === 'NotAllowedError' ? 'Authorization was denied or cancelled. Please try again, or review the site permissions in the browser.' : 'The audio input could not be opened: ' + (e.message || e.name));
  }
  if (kind !== 'mic' && !got.at(-1).getAudioTracks().length) {
    stopAll(got);
    throw new Error('The selected source does not include audio. Select a tab and enable the audio sharing option.');
  }

  stopAll(streams); if (actx) actx.close();
  analysers = []; streams = got;
  actx = new (window.AudioContext || window.webkitAudioContext)();
  await actx.resume();
  const mix = [actx.createGain(), actx.createGain()];
  got.forEach(stream => {
    const track = stream.getAudioTracks()[0]; if (!track) return;
    const src = actx.createMediaStreamSource(new MediaStream([track]));
    if ((track.getSettings().channelCount || 1) >= 2) {
      const split = actx.createChannelSplitter(2); src.connect(split); split.connect(mix[0], 0); split.connect(mix[1], 1);
    } else mix.forEach(m => src.connect(m));                      // mono source: same level on both channels
    track.addEventListener('ended', onEnded);
  });
  analysers = mix.map(m => { const a = actx.createAnalyser(); a.fftSize = 2048; a.smoothingTimeConstant = 0; m.connect(a); return a; });
  bufs = analysers.map(a => new Float32Array(a.fftSize));
}

/** Copies the samples read by the last readAudio() into `wave`, multiplied by `gain`. Returns false when no input is open. */
export function readWave(wave, gain) {
  if (!analysers.length) return false;
  for (let ch = 0; ch < 2; ch++) {
    const from = bufs[ch], to = wave[ch], skip = from.length - to.length;
    for (let i = 0; i < to.length; i++) to[i] = from[skip + i] * gain;
  }
  return true;
}

/** Writes the current RMS level of each channel, in dBFS, into `level`. */
export function readAudio(level) {
  for (let ch = 0; ch < 2; ch++) {
    if (!analysers[ch]) { level[ch] = -90; continue; }
    analysers[ch].getFloatTimeDomainData(bufs[ch]);
    let sum = 0; for (const v of bufs[ch]) sum += v * v;
    level[ch] = 20 * Math.log10(Math.sqrt(sum / bufs[ch].length) + 1e-9);
  }
}
