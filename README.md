# VU Meters

Analog VU meters, drawn on canvas, that move with the sound. Each one is modelled on photos of real hi-fi equipment: Yamaha M-5000 (silver and black), Technics SE-A1000, McIntosh MC7270, Sony TA-N77ES, Accuphase P-4500, Nagra, Pioneer Spec 2 and Revox B77, plus an LED meter.

The same project runs as a web page and as an Android app.

## Structure

- `web/index.html`: the meters and the whole interface, in a single file with no dependencies. This is the only place to edit them.
- `app/`: Expo / React Native project that shows that page in a WebView (Android) or an iframe (web).
- `app/modules/vu-audio/`: native Kotlin module that measures system audio and the microphone on Android.

## Web

Open `web/index.html` from `localhost` or over HTTPS; browsers block the microphone on plain HTTP. Add `?demo` to the URL to see the needles move without audio.

To export the static site to `app/dist/`:

```bash
cd app
npm install
npm run build:web
```

## Android

Requires JDK 17 and the Android SDK. Keep the project in a path without spaces, or the native build fails.

```bash
cd app
npm install
npm run sync
npx expo prebuild --platform android
cd android && ./gradlew assembleRelease
```

The APK is written to `app/android/app/build/outputs/apk/release/`. It is signed with the template's debug key, which is fine for installing it yourself but not for the Play Store.

System audio uses Android's playback capture, so the app asks for permission to record or cast. It only measures the level; nothing is recorded or sent. If the music app blocks capture, the meters fall back to the mono output level.

## Accuracy

Levels are RMS in dBFS. Needle ballistics are tuned by eye and do not follow the VU standard (IEC 60268-17), and the watt scales are decorative.
