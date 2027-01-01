import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import data from "./data.json";
import "./index.css";
import { injectSpeedInsights } from "@vercel/speed-insights";
if (
  import.meta.env.MODE === "production" &&
  import.meta.env.VITE_SPEED_INSIGHTS === "1" &&
  location.origin === "https://ike-folio.vercel.app" &&
  !navigator.globalPrivacyControl &&
  navigator.doNotTrack !== "1"
) {
  injectSpeedInsights({
    beforeSend(event) {
      const url = new URL(event.url, location.origin);
      return { ...event, url: url.origin + url.pathname };
    },
  });
}
const root = createRoot(document.getElementById("root"));
if (import.meta.env.DEV && location.hash.startsWith("#admin")) {
  const token = location.hash.split("/")[1];
  history.replaceState(null, "", "#admin");
  import("./Studio").then(({ default: Studio }) =>
    root.render(<Studio token={token} />),
  );
} else {
  if (import.meta.env.MODE === "portable") {
    // Keep the normal path keys for variant comparisons and media lookups.
    const files = JSON.parse(
      document.getElementById("embedded-images").textContent,
    );
    for (const [path, entry] of Object.entries(data.media)) {
      entry.url = files[path];
      for (const size of [96, 480])
        entry.thumbs[size] = files[entry.thumbs[size]];
    }
  }
  root.render(<App data={data} />);
  if (import.meta.env.DEV && window.parent !== window)
    window.addEventListener("message", (e) => {
      if (
        e.origin === location.origin &&
        e.source === window.parent &&
        e.data?.draft
      )
        root.render(<App data={e.data.draft} />);
    });
}
