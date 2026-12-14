import { requireNativeModule, type EventSubscription } from 'expo-modules-core';

export type InputKind = 'mic' | 'system' | 'both';
/** stereo: captured playback. output: output level meter (mono). mic: microphone only. */
export type MeterMode = 'stereo' | 'output' | 'mic';

type VuAudioNative = {
  start(kind: InputKind): Promise<MeterMode>;
  stop(): Promise<void>;
  enterMeterScreen(): Promise<void>;
  addListener(event: 'onLevels', fn: (e: { l: number; r: number }) => void): EventSubscription;
  addListener(event: 'onMode', fn: (e: { mode: MeterMode }) => void): EventSubscription;
  addListener(event: 'onStopped', fn: () => void): EventSubscription;
};

export default requireNativeModule<VuAudioNative>('VuAudio');
