// Web: the browser measures the audio by itself, so the page is shown as is.
export default function App() {
  return (
    <iframe
      src="meters.html"
      title="VU Meters"
      allow="microphone; display-capture; fullscreen"
      style={{ position: 'fixed', inset: 0, width: '100%', height: '100%', border: 0, background: '#000' }}
    />
  );
}
