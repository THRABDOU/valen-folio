// Exercise the opt-in build without contacting a public server.
import { build } from "vite";
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const { output } = await build({
  define: { "import.meta.env.VITE_SPEED_INSIGHTS": JSON.stringify("1") },
  build: { write: false },
});
const bundle = output.find((item) => item.type === "chunk" && item.isEntry);
const browser = await chromium.launch({
  executablePath: process.env.IKE_BROWSER,
});
try {
  for (const [host, privacy, expected] of [
    ["ike-folio.vercel.app", false, 1],
    ["ike-folio.vercel.app", true, 0],
    ["localhost", false, 0],
  ]) {
    const page = await browser.newPage();
    const origin = "https://" + host;
    let count = 0;
    await page.addInitScript((gpc) => {
      Object.defineProperty(navigator, "globalPrivacyControl", { value: gpc });
      window.si = (key, fn) => {
        if (key === "beforeSend") window.scrub = fn;
      };
    }, privacy);
    await page.route("**/*", (route) => {
      const path = new URL(route.request().url()).pathname;
      if (path === "/")
        return route.fulfill({
          contentType: "text/html",
          body: '<div id="root"></div><script type="module" src="/app.js"></script>',
        });
      if (path === "/app.js")
        return route.fulfill({
          contentType: "text/javascript",
          body: bundle.code,
        });
      if (path === "/_vercel/speed-insights/script.js") {
        count++;
        return route.fulfill({ contentType: "text/javascript", body: "" });
      }
      return route.abort();
    });
    await page.goto(origin + "/?private=1#archive");
    await page.locator("#archive").waitFor();
    assert.equal(count, expected, host);
    if (expected)
      assert.equal(
        await page.evaluate(() => window.scrub({ url: location.href }).url),
        origin + "/",
      );
    await page.close();
  }
  console.log(
    "Mocked monitoring check passed for opt-in, GPC, preview and URL redaction.",
  );
} finally {
  await browser.close();
}
