# VU Meters

Analog VU meters, drawn on canvas, that move with the sound. Each one is modelled on photos of real hi-fi equipment: Yamaha M-5000 (silver and black), Technics SE-A1000, McIntosh MC7270, Sony TA-N77ES, Accuphase P-4500, Nagra, Pioneer Spec 2 and Revox B77, plus an LED meter. Four oscilloscopes draw the waveform instead: a generic one, the Tektronix 475, the upper half of the Tektronix 547 and the Hewlett-Packard 180A.

The same project runs as a web page and as an Android app.

## Structure

- `skins/`: one file per meter. To add one, see [skins/README.md](skins/README.md).
- `web/`: the page: controls, audio input and needle movement.
- `scripts/`: build, local server and checks.
- `app/`: Expo / React Native project that shows that page in a WebView (Android) or an iframe (web).
- `app/modules/vu-audio/`: native Kotlin module that measures system audio and the microphone on Android.

## Web

Requires Node 20 or later.

```bash
npm install
npm run dev
```

`npm run dev` serves the page at `http://localhost:8000`; add `/?demo` to see the needles move without audio. `npm run build` writes it to `dist/index.html`, a single file with no dependencies. Serve it from `localhost` or over HTTPS, because browsers block the microphone on plain HTTP.

`npm run check` validates every skin.

## Android

Requires JDK 17 and the Android SDK. Keep the project in a path without spaces, or the native build fails. After `npm install` in the root of the repository:

```bash
cd app
npm install
npm run sync
npx expo prebuild --platform android
cd android && ./gradlew assembleRelease
```

`npm run sync` builds the page and copies it into the app. The APK is written to `app/android/app/build/outputs/apk/release/`. It is signed with the template's debug key, which is fine for installing it yourself but not for the Play Store.

System audio uses Android's playback capture, so the app asks for permission to record or cast. It only measures the level; nothing is recorded or sent. If the music app blocks capture, the meters fall back to the mono output level.

The same Expo project can be exported as a static site to `app/dist/` with `npm run build:web`.

## Accuracy

Levels are RMS in dBFS. Needle ballistics are tuned by eye and do not follow the VU standard (IEC 60268-17), and the watt scales are decorative.
