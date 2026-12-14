import { useEffect, useRef } from 'react';
import { AppState, PermissionsAndroid, StatusBar, StyleSheet, View } from 'react-native';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';

import VuAudio, { type InputKind } from './modules/vu-audio';
import { html } from './src/meters.generated';

const MIC = PermissionsAndroid.PERMISSIONS.RECORD_AUDIO;
const DENIED = 'Microphone authorization is required by Android to measure audio. Please enable it in the system settings.';

// Android: the meters are the same page as on the web. Audio is measured natively and only the levels are sent to it.
export default function App() {
  const web = useRef<WebView<object>>(null);
  const call = (fn: string, value?: unknown) =>
    web.current?.injectJavaScript(`window.VU&&VU.${fn}(${value === undefined ? '' : JSON.stringify(value)});true`);

  useEffect(() => {
    const subscriptions = [
      VuAudio.addListener('onLevels', ({ l, r }) => web.current?.injectJavaScript(`window.VU&&VU.levels(${l.toFixed(2)},${r.toFixed(2)});true`)),
      VuAudio.addListener('onMode', ({ mode }) => call('mode', mode)),
      AppState.addEventListener('change', state => { if (state === 'active') VuAudio.enterMeterScreen(); }),
    ];
    VuAudio.enterMeterScreen();
    return () => { subscriptions.forEach(s => s.remove()); VuAudio.stop(); };
  }, []);

  async function reportPermissions(blocked = false) {
    const granted = await PermissionsAndroid.check(MIC);
    call('permissions', { mic: granted ? 'granted' : blocked ? 'denied' : 'prompt' });
  }

  async function start(kind: InputKind) {
    try {
      const answer = await PermissionsAndroid.request(MIC);
      await reportPermissions(answer === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN);
      if (answer !== PermissionsAndroid.RESULTS.GRANTED) return call('started', { ok: false, error: DENIED });
      const mode = await VuAudio.start(kind);
      call('started', { ok: true });
      call('mode', mode);
    } catch (e) {
      call('started', { ok: false, error: e instanceof Error ? e.message : String(e) });
    } finally {
      VuAudio.enterMeterScreen();
    }
  }

  function onMessage(event: WebViewMessageEvent) {
    const message = JSON.parse(event.nativeEvent.data) as { type: string; kind?: InputKind };
    if (message.type === 'ready') reportPermissions();
    if (message.type === 'start' && message.kind) start(message.kind);
  }

  return (
    <View style={styles.screen}>
      <StatusBar hidden />
      <WebView<object>
        ref={web}
        // The https base address gives the page a stable origin, so it remembers the chosen meter and sensitivity.
        source={{ html, baseUrl: 'https://vumeters.local/' }}
        originWhitelist={['*']}
        onMessage={onMessage}
        javaScriptEnabled
        domStorageEnabled
        textZoom={100}
        overScrollMode="never"
        setSupportMultipleWindows={false}
        style={styles.screen}
      />
    </View>
  );
}

const styles = StyleSheet.create({ screen: { flex: 1, backgroundColor: '#000' } });
