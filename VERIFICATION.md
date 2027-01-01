# IKE / Afterimage — local verification

Checkout `E:\etc\ike-V2\valen-folio` on `feature/ike-afterimage`. Independent clone, GitHub origin. Verification snapshot before publication. The previous checkout and external launcher were left intact.

## Run

- View [the production build](http://127.0.0.1:4173/). Restart it with `npm run build` and `npm run preview`. The ignored output is .release, configured in vercel.json. The historical tracked dist/index.html is unchanged.
- Double-click `E:\etc\ike-V2\valen-folio\Launch-Portfolio.cmd` to edit. It calls `npm run admin`. The one-time link signs into [the local studio](http://127.0.0.1:5173/#admin). Opening the plain address without a session does not grant access. Sign out and use Ctrl+C in the launcher console to stop both listeners.
- Use Node 24 LTS. Run `npm ci` on a fresh checkout. Stop the editor before `npm test`. Set IKE_BROWSER to a local Chromium executable to include browser tests. The fixture suite creates an isolated directory with a space in its name. It never writes to live portfolio records.
- Backup in `E:\etc\ike-V2\baseline` includes the old private data. Keep it outside Git and all served directories. New save backups are in .studio. See doc/ for recovery and publishing.

## Evidence

| Check | Observation |
| --- | --- |
| Repository | Old clean main and remote HEAD both 8fe840d. Baseline clean install and production build passed. Separate clean install from a path with spaces passed. |
| Preservation | Deep equality of all original artworks, order, IDs, galleries, descriptions, tags and profile including hero and themes. The obsolete credential was removed. Ordered exhibition IDs and a media registry were added. All 26 covers, 18 alternates, unreferenced reverie-png-d429676c.webp and .gitkeep preserved. |
| Launcher | Called from unrelated directory with spaces with browser opening suppressed. Both loopback ports 5173 and 3001 had one PID. Second launch gave occupied-port guidance. Ctrl+C released both ports. Authenticated Chromium entry and phone preview tested separately. With Node removed from PATH the launcher showed setup guidance and exited 1. Empty collection preview also passed. |
| Security | Rejected unauthenticated reads and writes, wrong origin and token replay. Logout revoked session. Old value absent from release assets. Production editor marker scan passed. Static POST /api/save returned 404. Previously exposed credentials still exist in Git history and may still be live until a separate authorized release. Never reuse them. |
| Editor | npm test with Chromium passed. Fixture poster, banner, alternate, replacement, reorder, shared references, simulated failed rename, stale save, restart, UI add, rejected save retaining title, upload, save, refresh, deletion, undo and logout. |
| Original delivery | Three fixtures below passed as cover and alternate. Compared SHA-256 at input, stored bytes, restart, production build and direct GET. Checked selected and dialog currentSrc at 390×844 and 1440×900. Corrupt input rejected. The proxy returned HTTP 413 for 48 MiB plus one byte. Unavailable image retried successfully. |
| Build | npm run build and postbuild passed. 9,518,432 bytes in .release. All 44 local static GET bodies matched their baseline SHA-256 digests. Total display files 5,228,220 bytes. 88 separate previews total 1,955,774 bytes. No verified higher-resolution source candidates were supplied. |
| Interaction | Chromium checked 26 all, 23 posters, 3 banners, 4 Scarlet, all 46 ink and 20 tag totals, empty combined results, reset, comparison endpoints and alternates, wheel, fit, actual 960 × 1200 CSS pixels, Escape, focus return, filtered Back/Forward and direct alternate reload. |
| Touch emulation | Ink reveal and reduced-motion suppression, horizontal comparison 68% to 28%, vertical scroll 135 px, swipe, pinch, zoomed pan 110 px, unavailable-source retry. |
| Layout | Chromium captured cover, three prints and index at 320×568, 360×740, 390×844, 430×932, 844×390, 768×1024, 1024×768, 1366×768, 1440×900 and 1920×1080. No document-width overflow detected. Representative desktop, phone, landscape and tablet captures inspected. |

## Original fixtures

| File | Bytes | SHA-256 |
| --- | ---: | --- |
| PNG 6000 × 4000, fine type | 483172 | 3a04169acef4dda7b57b0e313589d58638b3bf501e8b3c0ecd69a766522ae66e |
| Tagged JPEG, orientation 6, displayed 640 × 960 | 4628 | 62c786fb258377dfa47764d7641b6e53d663dbcacfe43a464e415a5d1e1228d1 |
| Transparent WebP 240 × 400 | 46 | 2e1450c59c315cac5ab19e2dfdbc7bbe6656e3dd56eb59bc6b49b87672b570f4 |

The synthetic PNG compresses unusually well. One thousand uncached requests for it would transfer 483,172,000 body bytes. Check real export sizes before publication. The current collection contains legacy exports. Replace original accepts fresh source bytes without reconstructing missing detail.

## Local lab measurements

Headless Chromium on this Windows host, 390 × 844 emulated touch viewport. One cold and one warm load with reduced motion, 850 ms observation after load. Resource Timing transfer sizes exclude the HTML document. No originals requested on the initial cover.

| Load | LCP | CLS | Resource bytes | Long tasks |
|---|---:|---:|---:|---:|
| Cold | 312 ms | 0 | 2,008,055 | 0 |
| Warm | 204 ms | 0 | 9,600 | 0 |

With motion enabled, CDP main thread TaskDuration increased 5.2 ms over 3 idle seconds. A 20-change viewer run with 40 ms between clicks plus decode took 930 ms. Of 56 sampled frame intervals, none exceeded 25 ms. Maximum observed interval 16.8 ms. JS heap went from 1.92 MB idle to 5.21 MB after interactions. This excludes decoded image and GPU memory. No long tasks observed. A cache-disabled direct-link test including a forced reload measured 3.58 s to the visible AWAKEN original at 140 ms latency and 450,000 bytes/s download. These are individual lab observations. Field INP, p75 data and hardware dropped-frame counts are unavailable.

## Local captures

[Desktop](.review/full1440-0.png) · [Phone](.review/full390-0.png) · [Tablet](.review/full768-0.png) · [Landscape](.review/full844-0.png) · [AWAKEN](.review/full1440-1.png) · [A SHELTER FOR TWO](.review/full1440-2.png) · [A TASTE OF ASH](.review/full1440-3.png) · [Index](.review/full1440-4.png) · [Viewer](.review/v390.png)

## Remaining release checks

Only Chromium was exercised. No physical iOS or Android devices, Safari, screen reader, real browser 200% text-only scaling, or phone GPU and thermal measurements. The half-size desktop viewport check is only a proxy for zoom. Interrupted startup, actual default browser auto-open, and every customization combination were not independently tested. Desktop shortcut creation is outside this workspace's write access. The live domain was inspected but Vercel account integration, production branch and remote bytes have not been verified. Do not release until those are reviewed.

## 2026-12-31 release candidate update

The remaining checks above describe the original Afterimage release. For the current black hole portfolio, see the [milestone checklist](PROGRESS.md) and [verification instructions](doc/README.md). Production was last verified at 9cbdb0b. GitHub subsequently reported a successful production deployment of c4616a5, which includes the 074756a mobile update. The M14–M21 candidate still needs its own production verification.

Chromium and Playwright WebKit passed navigation and focus checks. The cover was tested with computed font sizes doubled. Chromium axe checks covered the cover, selected work, index and dialog. These tests do not establish full accessibility compliance. Native screen readers, browser text scaling, phone graphics and heat still need hardware review. The current candidate also needs a hosted CI run, approval, deployment and production verification.
