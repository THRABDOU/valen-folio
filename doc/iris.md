# IKE — Iris study

## M0 · Audit

The standalone study is for visitors to experience the illustration at rest, by touch and by mouse. The first review is about the light, anatomy and feel of the iris. Keep controls at the edges. Preserve the middle for the movement. Use the existing Space Grotesk, italic Bodoni and custom IKE outlines as a small signature only. Future integration is a separate decision.

- Starting point is 52af7a5 on a new local branch, feature/ike-iris. No applicable AGENTS.md. Reviewed the live Vercel front page in Chromium, project progress, verification, admin, customization and deployment notes. Live and local show 25 works and the raven. The saved selection is AWAKEN, A TASTE OF ASH and LAST BLOOM. Keep the order and data intact. A SHELTER FOR TWO is a later atmosphere brief.
- Vite + React. App owns hash history, filtered viewer scope and lineup. Cover swaps two sets of cropped WebP plates via pointer mask, CSS animation and Shift ink. Prints uses title tests for layout, intersection gating for masters and pointer capture for comparisons. Archive owns filtering. Viewer handles fit, pan and zoom. Space, Bodoni italic, Anton and the geometric wordmark are local. Keep the existing 44 px control minimum and reduced motion.
- Studio is a development-only dynamic import with a loopback API, one-time ticket, draft messages, revision checks and local backups. Public delivery uses .release. 25 covers and 18 alternates verified locally. Two unused local uploads and four thumbnails are outside Git. Do not include these in the review server or publish them.
- LASTGASP Medusa.tsx and medusaRenderer.ts use nested additive contours, translucent membranes and phase-delayed strands. Reuse the principle of local clocks, capped backing buffers, visibility gates and cleanup. REMORA Organism.tsx uses contour stations, curved fin rays, a traveling spine wave and selective edge highlights in its non-glyph drawing. Translate this into shared paths that split, occlude each other and reunite around the pupil.
- Applied design-first and Impeccable guidance to keep one focal subject and sparse real controls. Editorial Tech and Split Layout inform opposing edge alignments, without a center divider. Use the motion, shader and profiling guidance to separate scene state from rendering and verify elapsed time. Impeccable's context launcher couldn't install its engine in the restricted cache. Used the local references and direct Chromium screenshots instead.
- Baseline on Windows, headless Chromium using SwiftShader. One local production load at 1440 × 900, DPR 1. LCP 564 ms, CLS 0, Resource Timing transfer total 2,006,729 bytes excluding HTML, no original artwork requests, 96 rAF callbacks over about 1.6 s. A browser callback does not prove the GPU presented a frame. These figures are local observations, not field metrics.


## M1 · Isolated animated study

From valen-folio, run `node iris/preview.mjs` and open [the study](http://127.0.0.1:4285/). The allowlist binds only to loopback. No studio, portfolio originals or editing API are served. Use Ctrl+C to stop. The portable alternative is `node iris/portable.mjs` followed by opening `.review/iris/IKE-Iris.html` in a browser. That file embeds the scripts, type, wordmark and both rendering paths. Copy it to a phone for offline review. Some mobile file previewers disable JavaScript.

- Move over the iris to pull the tissue toward the pointer. Click, tap or activate the focused iris with Space or Enter for a contraction and outward wave. Shift ink crosses between cyan and vermilion. Pause freezes the illustration. Reduced motion starts paused, with a still response to activation. The study does not capture scroll or browser zoom.
- Regenerate the deterministic geometry with `node iris/engrave.mjs` using the existing Sharp dependency. The generator branches 460 bundles into 8,740 paths, then deposits short muscle fibres, scalloped folds, cross-grain contours and refracted glints. The 3072 × 768 lossless atlas stores three density fields in polar coordinates. The two small first-paint plates sample those fields through the same ink ramps.
- [WebGL review](http://127.0.0.1:4285/?webgl) uses a periodic mesh with up to 57,969 vertices, delayed radial displacement, independent texture coordinates, moving caustics, a local light response, and a colour lookup. Canvas draws up to 640 additional moving strands with travelling highlights and suspended motes. No image model or source eye was used.
- [Canvas review](http://127.0.0.1:4285/?canvas) skips the atlas download and shader. It retains the same live surface strands over two separately moving portions of the cached illustration. The core leads the wall during contraction. It sacrifices independent motion within the dense underlayer. This is the default on detected software renderers and when WebGL 2 is unavailable. Both modes cap DPR at 2, bound backing resolution, adapt detail to frame intervals and stop offscreen or in hidden tabs. Loss of context reveals the fallback while WebGL recovers.
- Visual revisions concentrated light along the irregular inner boundary, reduced disconnected specks, added overlapping root bundles and interrupted outer arcs, and kept the portrait edges clear of controls. Bounded glow fills reduced wasted Canvas work. No portfolio integration, exhibition transition, admin change or release in M1.

### Review evidence

Run `node iris/check.mjs` with the review server active and IKE_BROWSER set to the Chromium executable. Captures go to .review/iris. Checked 360 × 740, 390 × 844, 430 × 932, 844 × 390, 768 × 1024, 1366 × 768, 1440 × 900 and 1920 × 1080 in headless Chromium. Captured blue, pulse and red states at all eight. Layout and 44 px hit areas passed. Tested touch taps and desktop pointer input, Space and Enter, pause and resume, offscreen suspension, reduced motion and WebGL loss and restoration. Rechecked the single HTML copy offline at 390 × 844 in both modes, including Shift ink and Play.

One final Windows headless run with ANGLE SwiftShader. The test counts actual surface draw calls for about three seconds after switching ink. These are submission rates, not hardware presentation rates. Transfer sums use Resource Timing through the ink change and exclude the document.

| Viewport | Path | Draws / elapsed | Draws/s | LCP | CLS | Transfer bytes |
| --- | --- | --- | --- | --- | --- | --- |
| 390 × 844 DPR 2 | Canvas | 125 / 3002 ms | 41.6 | 168 ms | 0 | 515,904 |
| 1440 × 900 DPR 1 | Canvas | 78 / 3012 ms | 25.9 | 168 ms | 0.000011 or less | 515,904 |
| 390 × 844 DPR 2 | Forced WebGL | 52 / 3080 ms | 16.9 | 176 ms | 0 | 2,481,860 |
| 1440 × 900 DPR 1 | Forced WebGL | 52 / 3078 ms | 16.9 | 164 ms | 0.000011 or less | 2,481,860 |

Before bounding the glow passes and reducing redundant compositing, Canvas recorded 73 draws in 3011 ms on the phone viewport and 57 in 3074 ms on desktop. The software renderer did not reach 60 FPS. A physical GPU, sustained thermal behaviour, real phone browsers, screen readers and background-tab suspension were not independently measured. The preview contains no artwork requests. All 43 active local portfolio files still pass verify-media.js.
