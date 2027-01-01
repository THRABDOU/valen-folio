# IKE / Afterimage
M0 PASS — E:\etc\ike-V2\valen-folio, feature/ike-afterimage. No applicable AGENTS.md. Old D: absent. Clean main 8fe840d in C:/Users/Administrator/Documents/Codex/2026-12-31/new-chat/work/valen-folio matched remote HEAD. Independent local clone with GitHub origin. External ../baseline holds private JSON, artwork, hashes and status. 26 covers + 18 alternates, 44/44 SHA-256 matched. Extra WebP and .gitkeep retained. Node 24.12 npm 11.6 ci + build --outDir .baseline passed. React/Vite static site, unsecured Express writes, destructive cleanup and browser recompression to replace. No releases.

M1 — Launcher and studio implemented. node .review/login.mjs opened authenticated profile and artwork list. Vite production build excludes Studio. Desktop shortcut outside writable root, pending fixture checks.
M2 — All 44 legacy exports registered and checked, 88 derivatives (1,955,774 bytes). Streaming imports capped at 48 MiB and 80 MP, content-addressed originals. Synthetic round-trip gate planned for M7.
M3 — Prototype, live site and Valenized inspected in Chromium. Reviewed 1440, 390, 320, tablet and landscape browser captures. Adjusted tablet spacing, K/E cut and mast contrast. Source-size ink plates + independent cropped feathers, zero continuous JS frame loop.
M4 — Reviewed three real slider pairs at desktop, phone and landscape. Moved AWAKEN engraved rings off small labels, adjusted ASH plate spacing, put blue opposite the fire print. Native scrolling and chapter sheet entrances.
M5 — Index, filtered links and dialog viewer implemented. Reviewed 390 and 1440 index, retained all 46 inks including deep-blue.
M6 — Chromium tested all tag/ink filters, compare endpoints, 100% at 960 CSS px, wheel, focus return, filtered Back/Forward, real deep link. First phone lab found 2 masters requested before scrolling. Changed intersection margin to keep them deferred.

M7 — Local verification complete with gaps in VERIFICATION.md. No deployment.

| Status | Evidence |
|---|---|
| Pass | npm run build, postbuild credential markers, 44/44 SHA-256 local static GET checks. |
| Pass | npm test with Chromium, fixture CRUD, session, stale save, failed rename, original delivery and UI preview. |
| Pass | 50 layout captures, touch slider retest 68 to 28, 135 px vertical scroll, 0 masters at startup. |
| Lab | Emulated phone LCP 312/204 ms cold/warm, CLS 0. |
| Untested | Physical devices, OS browser association, Vercel integration and live file hashes. |

Next action is owner review at http://127.0.0.1:4173/. Nothing published.
Follow-up — Chromium fixture verified empty collection and 48 MiB + 1 upload rejection. Missing-runtime launcher returned 1. Production build passed. All 44 preview GETs verified again.

## IKE — Iris review
M0 complete on feature/ike-iris at base 52af7a5. Inspected production and local build in Chromium, both illustration references and the local workflow. Baseline and constraints in doc/iris.md. No changes to the portfolio, its data or the studio.
M1 in progress. Standalone procedural iris only. Stop before integration for visual review.
M1 complete for visual review. Standalone iris under iris/ with WebGL 2, Canvas fallback, both inks, pointer, touch, keyboard and pause. Run node iris/preview.mjs for http://127.0.0.1:4285/ or node iris/portable.mjs for .review/iris/IKE-Iris.html. All eight browser layouts captured. Offline review and context recovery passed. Software rendering remained below 60 FPS. See doc/iris.md for measured results. Stop here until visual review. No integration or publishing.

### M1 variation — Black hole
Preserve the iris for comparison. Explore light bending, a moving inclined disk and an interactive flare in a second standalone study. Same branch and isolation from the portfolio.
Black hole review ready at http://127.0.0.1:4286/ with offline HTML in .review/horizon. Both inks and all eight sizes checked. See doc/black-hole.md for workflow, measured rates and limitations. Original iris still available at port 4285. Stopped before integration.

M1 realism pass in progress. Replace the fixed long exposure and thin overlaid trails with ray-bent moving plasma, then verify visible flow in both modes.
M1 realism pass ready for review at http://127.0.0.1:4286/. Both renderers now animate gas along bent light paths, with differential orbital flow, occlusion, asymmetric brightness and flares. Confirmed all eight sizes, inspected successive frames, retested the landscape crop, and verified offline playback in both modes. See doc/black-hole.md for measurements and limitations. Offline HTML and the five-second Orbit.webp are in .review/horizon. No portfolio integration or publishing.
M2 — Integrated approved black hole and new signature at 1440 and 390. Verified Shift ink, flare and zero initial master requests. Dormant raven files retained.
M3 — Native scroll, masked typography, pointer light, ink and global pause. Motion stops for modal viewing. Verified reduced-motion hero and keyboard-operable buttons.

### Integrated portfolio verification | 2026-12-31

Local checkpoint on feature/ike-iris. The isolated M1 review notes above are historical. The integrated version uses the black hole, section atmospheres, index previews and full viewer. The saved 25 works and the selection of AWAKEN, A TASTE OF ASH and LAST BLOOM are unchanged. A SHELTER FOR TWO remains available in Studio.

- Production build passed. The build filters the media registry, originals and thumbnails to the active portfolio. All 43 originals (5,117,580 bytes) matched SHA-256 on disk and over loopback HTTP. The build contains 86 thumbnails. Four unused originals were left on disk outside the release, including two untracked uploads. Keep these and their unused thumbnails out of staging.
- npm test passed with IKE_BROWSER set to Chromium. The fixture checks recovery files, exclusion of removed media from the bundle, Studio save and reload, and draft preview ink and motion changes. See doc/customization-guide.md and doc/deployment-guide.md.
- Local .review/release.mjs passed against Vite preview at 1440 x 900 and touch-emulated 390 x 844. Checked ink, flare, pause, comparison, version selection, Fit, 100%, keyboard navigation, filters, previews and Back. Both restored scroll exactly, with zero initial original requests and no page errors. Local LCP was 536 and 464 ms respectively. Canvas draws were below 60 per second in headless Chromium. These measurements overlap the Studio tests.
- Next review the integrated site on physical phone and desktop hardware, including sustained animation, touch and reduced motion. Run npm run preview for http://127.0.0.1:4173/ after a build. No deployment or live verification. Changes remain uncommitted.

### Integrated motion and touch review

- Profiled the local production page at 1440 x 900 and touch-emulated 390 x 844 using the Canvas renderer. At the first print, desktop Chromium counted 25 hidden disk draws in 1,259 ms before the fix and zero in 1,209 ms after it. The visible rings continued to draw. The footer resumed its own animation. Both sizes recorded zero continuous canvas draws in the index, behind the viewer and while paused.
- Direct artwork links now skip gas and sky downloads and lens construction until the cover is visible. Pausing an exhibition preserves its animation phase. Fixed one-finger panning after a pinch and checked comparison dragging, native vertical scrolling, Fit and swipe navigation.
- A 10-second visible cover sample counted 309 Canvas draws over 10,062 ms desktop and 303 over 10,081 ms mobile. These are headless software rendering observations. Chromium also passed a separate forced WebGL loss, Canvas fallback, offscreen recovery, orientation change and resume check.
- npm run build, 43 active media checks, npm test with IKE_BROWSER, npm run test:preview and git diff --check passed. See doc/README.md for reproduction. The saved collection is unchanged. No commit or deployment.
- Still open for physical devices are sustained GPU performance, thermal behavior and native touch on iOS and Android.

### Portable portfolio review

Generated .review/IKE-Portfolio.html (10,771,619 bytes) with npm run portable. This private local review file includes the 25 saved works, active galleries, thumbnails, disk textures, fonts and font licenses. Studio, inactive originals and their thumbnails are excluded. The file omits Copy link to avoid sharing a local path. The regular website retains Copy link.

npm run test:portable verified exact bytes for 43 original images and 86 thumbnails. Chromium offline mode exercised all original routes at a 390 x 844 touch viewport, desktop navigation at 1440 x 900, ink and flare controls, and live draws on Canvas and WebGL. The regular production build, Studio tests with IKE_BROWSER, npm run test:preview and git diff --check passed. The collection is unchanged. No external transfer, commit or deployment.

See doc/README.md for regeneration and the remaining physical phone checks. Mobile file previewers may restrict local JavaScript. Offline load times are not representative of the hosted site.

### Title and animation performance

Replaced the portfolio IKE lettering with a custom inline serif SVG. The footer, offline copy and social preview use the new design. The isolated studies retain their previous lettering. Checked ten layouts from 320 x 568 to 1920 x 1080. No new font dependency. Preloaded the existing Space font and removed animated tracking from print headings.

The integrated Canvas path runs the disk calculations in a worker when supported. It transfers a reusable frame buffer and keeps only the latest input while busy. The lowest Canvas resolution budget changed from 480k to 360k pixels, with dynamic scaling. Hardware WebGL retains its original resolution budgets. Verified worker and no-OffscreenCanvas operation, WebGL recovery, motion, touch, Studio, offline navigation and all 43 active media files. The new .review/IKE-Portfolio.html is 10,778,351 bytes.

Local headless Chromium, forced Canvas, simulated 5 Mbps down and 80 ms latency, six seconds after the first disk frame. Desktop 1440 x 900 and emulated phone 390 x 844 DPR 2. Before to final draw submissions per second were 23 to 36 and 28 to 42 respectively. The 95th percentile frame interval went from 67 to 39 ms and 54 to 29 ms. Final LCP was 968 and 1,016 ms, CLS zero on both. First live draw at 2,727 and 2,793 ms with a static plate during startup. One long task per run remained (130 and 122 ms). These figures are local observations, not guaranteed presentation rates. Zero initial master requests. Vercel cache rule scoped to versioned assets. No deployment or physical phone measurement.

### Production verification after pull request 2

GitHub main at 9cbdb0b is the merge of feature/ike-iris. The tree matches bc7d091 and GitHub reported a successful Vercel deployment. Verified the existing https://ike-folio.vercel.app/ release without publishing changes.

- A fresh build and npm run test:live passed. Home page, 5 versioned assets, 8 site files, 43 original images and 86 thumbnails matched. The local robots.txt and sitemap.xml end in CRLF while Git and the server have LF. All other checks used exact bytes. The home page revalidates and versioned assets have a one-year immutable cache policy.
- Live Chromium desktop and emulated phone tests passed. Checked the updated logo, responsive cover, Shift ink, viewer, filter persistence and exact Back scroll restoration. The opt-in live Canvas suite also passed touch comparison, vertical scrolling, pinch to pan, swipe, reduced motion, offscreen suspension, worker and no-OffscreenCanvas rendering.
- Four fresh browser contexts per viewport. LCP at 1440 x 900 was 3184, 860, 944 and 996 ms. At 390 x 844 DPR 2 it was 832, 868, 820 and 2028 ms. Initial artwork requests were zero in every run. In the slowest mobile sample the static plate painted at 2028 ms while the gas texture finished at 9443 ms. Investigate that variation under real mobile network conditions. These are lab samples, not field performance or physical device results.
- Live checks are documented in doc/deployment-guide.md. No changes to the production site or saved artwork data in this pass.

### Mobile cover loading

The local build preloads the static cover, selects one texture pair per mount and waits for each selected work to enter the viewport before requesting its previews. Phone textures total 155,738 bytes, down from 631,074. Desktop and portable retain the full maps. All 43 active originals passed verification.

Local Chromium at 390 x 844, DPR 2, forced Canvas, 100 ms latency. Each result averages two cold contexts per connection speed. Motion timing records the first Canvas frame submission. Resource transfer excludes the HTML document.

| Download | LCP before / after | First frame before / after |
| --- | --- | --- |
| 1.6 Mbps | 2.66 s / 1.52 s | 6.69 s / 2.83 s |
| 5 Mbps | 1.01 s / 0.82 s | 2.90 s / 1.54 s |

Initial transfer fell from 1,102,154 to 378,576 bytes. All measured loads had zero layout shift and zero original artwork requests. Checked ten viewport sizes, WebGL recovery across rotation, both Canvas paths, touch gestures, reduced motion, Studio and offline export. Build, test, test:preview, portable and test:portable passed. This change remains local. Recheck on Vercel and a physical phone after release.

## M14–M21 · Release candidate · 2026-12-31

These entries supersede the earlier release status. The starting commit is 074756a on feature/ike-iris. Pull request 3 merged that mobile update into main at c4616a5. GitHub reports a successful production deployment for that revision. The M14–M21 candidate is approved for a feature branch push. Merging and visitor reporting remain pending.

### Milestones done locally

- [x] **M14 · Release preparation done.** Built .release and verified the active collection. Added deployment checks for the per-work pages and response headers. Confirmed 25 works, 43 originals and 86 thumbnails. No unpublished upload or Studio code was included in the build.
- [x] **M15 · Browser and emulated-device checks done.** Chromium and Playwright WebKit passed portrait and landscape layout, reduced motion, viewer navigation and focus restoration. Chromium also passed touch comparison, pinch, pan, swipe, Canvas fallback, pause and resumption. The 30-second test recorded activity in every five-second window. Hardware checks are open below.
- [x] **M16 · Accessibility improvements done.** Added keyboard zoom and fit, named viewer regions, live artwork and version announcements, high-contrast focus styles and reliable focus return. Fixed a title and controls overlap with doubled text. Chromium axe checks reported zero violations in the tested cover, index, viewer and selected work states. Human screen-reader review remains open.
- [x] **M17 · Discovery and sharing done.** Generated 25 stable artwork pages with canonical URLs, artwork-specific social previews, VisualArtwork structured data and a script-free fallback. Added collection markup, a 26-URL sitemap and linkable index rows. Verified metadata against the saved artwork data. Legacy hash routes and offline navigation still work.
- [x] **M18 · Studio improvements done.** Collection and exhibition order support drag and arrow controls. Added a compact sequence list, tab-scoped draft storage with revision checks, restore, discard and disk settings reset. The isolated Studio test covered reorder, undo, reload, draft restore, successful save, stale saves, failed writes and backups.
- [x] **M19 · Visual polish done.** Added thumbnail-backed loading states and a clearer retry action, eased artwork reveals, faded scene edges and softened rings behind mobile labels. Improved viewer control contrast and copy feedback. Reviewed the cover, three selected works and viewer at phone width.
- [x] **M20 · Monitoring implementation done.** Added a GitHub Actions workflow, repeatable mobile performance checks and opt-in Vercel Speed Insights. An in-memory build with mocked requests verified production-origin gating, privacy opt-out and removal of query strings and fragments. No visitor data was collected.
- [x] **M21 · Local release audit done.** Updated six dependencies with compatible fixes. npm audit reported zero known vulnerabilities after the update. Checked the response policy in both engines and verified a private restore of 130 files in isolation. The checkpoint is .studio/recovery-d3bbe9d8d1144f4e. Active files and the saved selection are unchanged.

### Final local evidence

The last forced Canvas load at 390 × 844 DPR 2, 1.6 Mbps and 100 ms latency transferred 379,548 resource bytes excluding HTML. LCP was 1,856 ms and the first Canvas submission was at 3,382 ms. Layout shift was zero. No original artwork was requested on the cover. The six consecutive five-second windows recorded 186, 205, 235, 133, 130 and 215 draw submissions. These measurements describe one lab run. They cannot establish physical display frame rates or sustained phone performance.

Passed npm test, build, test:preview, test:release, test:performance, test:monitoring, test:recovery, portable and test:portable. Verified all 129 embedded media files in the offline export. Local formatting and whitespace checks passed. See [review instructions](doc/README.md), [Studio controls](doc/admin-guide.md) and [deployment and recovery](doc/deployment-guide.md).

### Remaining sign-off

- [ ] **M15 and M16** · Run the physical iOS and Android checklist, including native touch, GPU and heat, VoiceOver, TalkBack and browser text enlargement. Hardware was unavailable here.
- [ ] **M14** · Confirm hosted CI and the new preview. After approval, merge the reviewed revision and verify the Vercel production build. Run npm run test:live and npm run test:preview -- --live from that revision.
- [ ] **M20** · If approved, enable Speed Insights for the production build, check real samples after traffic arrives and record field performance separately from lab observations.
- [ ] **M21** · Confirm the live headers, cache policy, original hashes, direct page links and rollback deployment. Keep a separate trusted copy of the private checkpoint.
