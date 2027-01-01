# IKE — Black hole study

This second M1 composition is isolated from the portfolio. The [iris](http://127.0.0.1:4285/) remains available for comparison. No portfolio entry point, original artwork or studio configuration changed.

## Review

Run `node horizon/preview.mjs` from valen-folio and open [the black hole](http://127.0.0.1:4286/). Move the pointer over the disk to illuminate the gas, tap or click for an orbital flare, and choose Shift ink for the copper and vermilion treatment. The accelerated renderer also varies the line of sight. Enter or Space activates the focused scene. Pause stops the loop. Reduced motion starts paused.

Run `node horizon/portable.mjs` to regenerate `.review/horizon/IKE-Black-Hole.html` for offline playback in a browser. The review directory also contains Orbit.webp, a five-second, 120-frame render of the software model with a flare and palette transition. The clip uses a fixed time step, so it does not benchmark playback.

## Realism and motion

- The old long exposures and overlaid streaks have been replaced. Both renderers now sample moving gas along curved light paths. The shadow stays dark while the approaching side brightens. Foreground emission obscures the ring, and a fainter second view bends below the disk.
- orbits.js tabulates the Schwarzschild null orbit equation in a ray plane. Both paths sample this table for two equatorial crossings. This is a stylized thin-disk illustration. Emission, attenuation, texture coordinates, stellar arcs, lens scatter, colours and orbital times are art-directed. No claim of calibrated radiative transfer or a rotating spacetime.
- `node horizon/expose.mjs` creates gas.webp, three stacked density fields parameterized by azimuth and log radius. Knots shear into tails. Two overlapping time windows bound the stretch without a hard loop. `node horizon/sky.mjs` rebuilds sky.webp and the initial azure frame. The latter is replaced as soon as the first live frame is ready.
- [WebGL 2](http://127.0.0.1:4286/?webgl) looks up ray intersections in the fragment shader. [Canvas](http://127.0.0.1:4286/?canvas) caches the intersections in short batches and animates material at the illuminated pixels. Its camera stays fixed and it selects the brighter crossing. Software rasterizers default to Canvas. Both paths cap resolution, pause offscreen, support reduced motion and render the two inks from the same field.

## Mobile loading

The portfolio selects the smaller maps at mount for viewports up to 700 CSS pixels wide, coarse pointers up to 600 pixels tall and browsers requesting reduced data use. Rotation reuses the loaded pair. The standalone study and offline export retain the full maps. The static build preloads the initial azure image only when the disk is the active cover.

Run `node horizon/expose.mjs --mobile` and `node horizon/sky.mjs --mobile` to regenerate the compact maps from the same fields. The Canvas renderer uses the decoded atlas width to wrap each of the three density fields. Keep widths a power of two. Run `npm run build` and `npm run test:preview` to check the 180 KB combined mobile texture budget, image preload and deferred gallery requests.

## Verification

With the server running, set IKE_BROWSER to a Chromium executable and run `node horizon/check.mjs`. Captures go in .review/horizon. Captured 360 × 740, 390 × 844, 430 × 932, 844 × 390, 768 × 1024, 1366 × 768, 1440 × 900 and 1920 × 1080. Exercised tap, pointer, keyboard, both inks, pause, offscreen suspension, reduced motion, context loss and restoration.

Windows headless Chromium, SwiftShader, before a final fade at the very edges of the landscape crop. Counted putImageData or drawArrays calls in a three-second observation after changing ink. These are submissions, not measured display refresh.

| Viewport | Canvas | Forced software WebGL |
| --- | --- | --- |
| 390 × 844, DPR 2 | 127 / 3.023 s | 22 / 3.293 s |
| 1440 × 900, DPR 1 | 80 / 3.021 s | 19 / 3.210 s |

Software WebGL is slow here. No hardware GPU, physical phone or sustained thermal measurements. The first visible plate precedes animated rendering during initialization. LCP is not a time-to-animation measurement.
