import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import data from "./data.json";
import "./index.css";
const root = createRoot(document.getElementById("root"));
if (import.meta.env.DEV && location.hash.startsWith("#admin")) {
  const token = location.hash.split("/")[1];
  history.replaceState(null, "", "#admin");
  import("./Studio").then(({ default: Studio }) =>
    root.render(<Studio token={token} />),
  );
} else {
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
