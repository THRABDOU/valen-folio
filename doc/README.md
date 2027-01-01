# IKE — Afterimage
Use Launch-Portfolio.cmd for editing. See admin-guide.md, customization-guide.md and deployment-guide.md here. For a read-only local preview use npm ci, npm run build and npm run preview. The Vite output is .release, separate from the historical dist snapshot.

## Local regression checks

Set IKE_BROWSER to a Chromium executable. Stop the local Studio before running npm test so its isolated fixture can use port 5173. Then run npm run build and npm run test:preview. The preview test starts a temporary loopback server for .release and closes it afterward. It runs independently of the normal preview on port 4173.

The preview test targets the current exhibition with the animated black hole, an animated first print with a comparison slider, and multiple works. It checks Canvas draw calls, direct links, reduced motion, pause and resume, vertical scrolling, pinch, pan and swipe. If the saved presentation changes, update the scenario to match. Use a physical device for GPU and touch review.

## Private offline review

Run `npm run portable` from the project folder to regenerate `.review/IKE-Portfolio.html` from the saved portfolio. This build runs in memory and leaves the normal website in `.release` alone. With IKE_BROWSER set, run `npm run test:portable` to compare embedded media bytes and exercise the file offline.

The file includes the full, unmodified active artwork exports and their metadata. Keep it on trusted devices. Only the HTML file needs to be transferred. Open it in a browser that supports JavaScript in local files. Some phone file previewers block scripts. The Instagram link still needs the internet. Copy link is omitted because local file paths are private and device-specific.

### Phone check

1. Try the cover with reduced motion enabled. Check Play, Pause, Shift ink and tap-to-flare. Rotate the phone and confirm the controls stay visible.
2. Scroll through the first print vertically, then drag the comparison horizontally. The first gesture should scroll without moving the divider.
3. Open the full piece. Pinch to zoom, lift one finger and keep panning. Choose Fit and swipe to the next piece. Close and check the scroll position.
4. Filter the index, expand a preview and open a piece. Use Back and confirm the filter remains selected.
5. Leave the disk moving for several minutes. Note any stutter or device heating, along with the device, OS, browser and whether power saving is enabled.
