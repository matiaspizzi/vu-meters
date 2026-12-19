# Skins

One file in this folder is one meter. Every `.js` file is picked up by the build and shows up in the selector by itself: there is no list to update.

## Adding one

From the root of the repository, after `npm install`:

```bash
npm run new-skin -- my-amplifier "My Amplifier"
npm run dev
```

The first command creates `skins/my-amplifier.js` from a template that already works. The second one serves the page at `http://localhost:8000`; edit the file and reload. These addresses help while drawing:

- `/?skin=my-amplifier&demo`: that skin with synthetic audio.
- `/?skin=my-amplifier&level=-20`: both needles held at −20 dB, to compare against a photo. `level=-20,-3` sets left and right.

Before uploading it, run `npm run check`. It validates the structure and tries the drawing code over the whole range on a simulated canvas. It finds most mistakes but it is not a browser, so look at the skin in one too.

## Structure

```js
export default {
  name: 'My Amplifier',
  view: { x: 0, y: 0, width: 1800, height: 700 },
  motion: { type: 'needle', stiffness: 300 },
  setup() { return { plate }; },
  draw(c, { db, peak, wave }, art) { }
};
```

| Field | Required | What it is |
| --- | --- | --- |
| `name` | yes | Text in the selector. It cannot be repeated. |
| `view` | yes | Rectangle that must always be visible, in the skin's own units. It is scaled to fit the screen and centred. |
| `motion.type` | yes | `'needle'` has the weight of a real needle; `'bars'` reacts faster, for LEDs. |
| `motion.stiffness` | yes | How fast it moves. The current needles go from 170 (slow, Revox) to 430 (fast, Nagra). |
| `draw` | yes | Draws one frame. |
| `setup` | no | Prepares the heavy artwork and returns it. |
| `order` | no | Position in the selector, lowest first. Without it, the skin goes after the others, by name. |

Any other field is rejected, so that a typing mistake does not go unnoticed.

### `setup()`

Runs once, the first time the skin is shown. Whatever it returns arrives in `draw` as `art`. Canvases, textures and `Path2D` objects are created here and never when the file loads.

### `draw(c, { db, peak, wave }, art)`

Runs on every frame, so it should do little: paint the background, the prepared artwork and the needles.

- `c` is a canvas 2D context that already uses the units of `view`, in its default state. Every `save()` needs its `restore()`.
- `db` is the level of `[left, right]`, from −62 to +6, with the movement already applied. The sensitivity control is already added: with it at 0, a level of 0 is the digital maximum. If 0 on the real dial is below the maximum, as on a VU meter, add that difference to `db` before drawing: the Revox adds 12.
- `peak` is the highest recent level of each channel, for peak indicators.
- `wave` is `[left, right]`: the latest 2048 samples of each channel, oldest first, with the sensitivity already applied, so 1 is the digital maximum at a sensitivity of 0. Only waveform displays such as `oscilloscope.js` need it. In the demo, with `?level` and in the Android app, which only receives levels, it is a made-up tone whose level follows `db`.
- The background must go well past `view`, because screens have other proportions. −9000 to +9000 is enough.

## Rules

- The file name is the skin's identifier: lowercase letters, numbers and single hyphens. Renaming it makes people lose their saved choice.
- One file per skin, without images or other external files. The page has to work as a single HTML file.
- Files and folders that start with `_` are not skins. Use them for code shared between skins, such as `_yamaha-m5000.js`, which is drawn in silver and in black.

## Helpers

`import { … } from './_kit/index.js'`. Each one is documented in [its file](_kit/index.js).

| Helper | For |
| --- | --- |
| `layer`, `drawLayer` | Painting artwork once, and drawing it back in place |
| `drawNeedle` | A straight needle on a fixed pivot, from a table of dB and angles |
| `brushedTile`, `grainTile` | Brushed metal and film grain textures |
| `lin`, `rrect`, `clipTo` | Gradients, rounded rectangles and clipping |
| `strokeText` | Square, wide lettering that system fonts do not have. Capitals, digits and a few signs; see [its file](_kit/stroke-text.js) |
| `canvas`, `interp`, `clamp`, `rad`, `lcg`, `xorshift` | Canvases, interpolation, limits, angles and repeatable random numbers |
