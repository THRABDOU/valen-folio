# Local saves and release
Review the changes in src/data.json, public/artworks and public/thumbs. Uploads land on disk even if a draft is cancelled. Studio can serve every file under public. The production build copies only the originals and thumbnails referenced by the saved cover, artwork list and galleries. It also omits unused media records from the browser bundle. Other public folders are copied as usual. Publish only the built .release directory. Keep unused uploads out of Git and any source upload. Review every new file before staging, including embedded location, profile and author metadata. Export a clean file yourself when needed. Keep masters offline too.

Run npm test and npm run build. Check .release and npm run preview. Review total bytes, expected traffic and the current [Vercel limits](https://vercel.com/docs/limits) and [GitHub file rules](https://docs.github.com/en/repositories/working-with-files/managing-large-files/about-large-files-on-github). GitHub blocks files above 100 MiB. Vercel Hobby CLI source uploads have a 100 MB limit. The editor's conservative per-file ceiling is 48 MiB. Keep anything larger offline until direct static storage without transformations is separately approved. Never publish a thumbnail in place of a master.

Verify the connected project, production branch, domain ike-folio.vercel.app and output .release with the owner. Only publish with explicit permission. Keep the previous deployment for rollback. After release compare the SHA-256 of each direct image response body with data.media. Roll back on mismatch. For local recovery stop the studio and copy the desired .studio JSON backup to src/data.json after preserving the current version and checking its referenced files. Never restore an obsolete credential.

## Cache check on Vercel

The cache rule in `vercel.json` applies to `/assets/` only. Vite puts a content hash in each generated filename there. Keep manually named files out of that directory so a revised file always gets a fresh URL. The HTML, unversioned fonts and gallery originals keep their normal cache behavior.

After an authorized deployment, inspect the response headers for one generated script and the home page. Check the script for `Cache-Control: public, max-age=31536000, immutable` and confirm the home page does not inherit that rule. See [Vercel configuration](https://vercel.com/docs/project-configuration/vercel-json).

## Verify a deployment

From a checkout of the deployed revision, run `npm run build` followed by `npm run test:live`. This reads the production site at https://ike-folio.vercel.app/. It checks the home page and versioned bundles first. A different deployed build stops the check before it requests the artwork URLs. The remaining checks compare the logo, fonts, social preview, page texture, crawler files, active originals and thumbnails. Only robots.txt and sitemap.xml allow Windows line endings. Media comparisons use the exact bytes.

For the current black hole exhibition, set IKE_BROWSER to a Chromium executable and run `npm run test:preview -- --live` to test the deployed Canvas fallback, gallery gestures, navigation and reduced motion. Without `--live`, this test remains on loopback. Both checks are read-only and run on demand.

## Approval and rollback

Keep the release candidate local until approved. After approval, push the reviewed files, inspect the new preview and CI result, then merge only the approved revision. Publish the .release output including the generated work directory and sitemap. A shared /work/<id>.html page opens the corresponding viewer. Older hash links remain supported. Verify the deployed revision with both live checks above. Test a direct artwork page after a hard reload and confirm that closing it returns to the index. If verification fails, restore the previous known-good deployment and verify it against its matching checkout.

## Optional performance reporting

Real visitor reporting defaults to off. After approval, check project settings and usage with the owner, then follow the [Vercel Speed Insights setup](https://vercel.com/docs/speed-insights/quickstart). Set VITE_SPEED_INSIGHTS=1 for the production build and use the same flag locally when comparing live bytes. The integration runs only on the canonical production origin. It skips Global Privacy Control and Do Not Track requests and strips the query and fragment before reporting. Verify the script and vitals requests and confirm real samples in the dashboard after traffic arrives. To turn it off, remove the flag and rebuild.

## Private recovery

Run `npm run test:recovery` to make and verify a checkpoint in .studio/recovery-<digest>. Each checkpoint contains src/data.json, active originals, both thumbnail sizes and manifest.json. The test restores a separate temporary copy and checks every file against the source. Existing checkpoints are verified without being overwritten. Keep an independent copy on trusted storage. This checkpoint excludes inactive files, unpublished uploads, code and credentials.

For recovery, stop Studio, preserve the current tree, and work in a separate checkout of the matching code. Copy the checkpoint's src/data.json and public artwork and thumbnail directories into it. Run `npm run build` and `npm run test:preview` before adopting that checkout. Compare the saved artwork selection and thumbnails. Keep .studio and .review private.
