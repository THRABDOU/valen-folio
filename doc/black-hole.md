# IKE — Black hole study

This is the second M1 composition. It lives outside the portfolio so the [iris](http://127.0.0.1:4285/) remains available for comparison. No app entry point or portfolio asset has changed.

## Review

Run `node horizon/preview.mjs` from valen-folio and open [the black hole](http://127.0.0.1:4286/). Use the pointer to change the inclination and local light, tap or click to flare, and choose Shift ink to crossfade the two inks. Keyboard users can activate the focused scene with Enter or Space. Pause stops the loop and reduced motion starts paused. In portrait the disk tilts more steeply to keep the shadow large and both sides of the stream visible.

For an offline copy run `node horizon/portable.mjs` and open `.review/horizon/IKE-Black-Hole.html` in a JavaScript-enabled browser.

## Drawing

- The lens is artistic. Its curves approximate a bent far side, a foreground disk crossing the shadow and a secondary arc near the lower rim. It does not solve relativistic ray equations.
- `node horizon/expose.mjs` regenerates the long exposures from seeded orbital paths, tangentially stretched background light, a narrow photon ring, scattering and the iris ink curves. This step uses Sharp on synthetic buffers only.
- The live layer projects 280–1,100 trails into screen coordinates. Inner streams move faster. A flare briefly accelerates them and sends a bright band through progressively larger orbits. A [WebGL 2 pass](http://127.0.0.1:4286/?webgl) adds motion within the underlying gas. [Canvas](http://127.0.0.1:4286/?canvas) keeps the two exposures and the live orbits without the shader, and is preferred on detected software renderers.
- To repeat the checks, point IKE_BROWSER to a Chromium executable, start the preview server and run `node horizon/check.mjs`. Captures are written under .review/horizon.


## Verification

Captured and visually reviewed cyan and vermilion at 360 × 740, 390 × 844, 430 × 932, 844 × 390, 768 × 1024, 1366 × 768, 1440 × 900 and 1920 × 1080. The Chromium checks exercised pointer and tap flares, Shift ink, pause, keyboard input, minimum target sizes, reduced motion, offscreen suspension and context restoration. Both rendering paths ran offline at 390 × 844 with networking disabled.

Final Windows headless Chromium run, SwiftShader, after switching ink. The Canvas layer recorded 89 draws over 3.004 seconds at 390 × 844 (DPR 2), and 76 over 3.066 seconds at 1440 × 900 (DPR 1). The earlier desktop version rotated a large transparent canvas and managed 26 in 3.013 seconds. The final overlay draws directly into the viewport. Forced WebGL recorded 33 in 3.155 seconds and 28 in 3.145 seconds respectively. Resource Timing total through the first ink change was 846,678 bytes excluding HTML. Draw counts measure submissions, not display refresh. No physical GPU or phone measurements. The 60 FPS target remains unverified.
