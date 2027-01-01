import { useEffect, useRef, useState, useLayoutEffect } from "react";
import {
  ArrowLeft,
  ArrowRight,
  X,
  Link2,
  Info,
  Minus,
  Plus,
} from "lucide-react";
import { Original, versions, pad, thumb } from "./Prints";
import { palette } from "./Archive";
import "./viewer.css";
import { workHref } from "./routes";
function Lens({ origin, url, title, step, setMagnified, preview }) {
  const frame = useRef(),
    [dims, size] = useState(),
    [scale, zoom] = useState(0),
    gesture = useRef(),
    anchor = useRef();
  function fit() {
    const f = frame.current;
    return dims
      ? Math.min(1, f.clientWidth / dims.width, f.clientHeight / dims.height)
      : 1;
  }
  function magnify(value, x, y) {
    if (!dims) return;
    const f = frame.current,
      r = f.getBoundingClientRect(),
      img = f.querySelector("img").getBoundingClientRect();
    x ??= r.left + r.width / 2;
    y ??= r.top + r.height / 2;
    anchor.current = {
      u: (x - img.left) / img.width,
      v: (y - img.top) / img.height,
      x: x - r.left,
      y: y - r.top,
    };
    zoom(value <= fit() ? 0 : Math.min(6, value));
  }
  useLayoutEffect(() => {
    setMagnified(Boolean(scale));
    const f = frame.current,
      a = anchor.current;
    if (scale && a) {
      f.scrollLeft = a.u * dims.width * scale - a.x;
      f.scrollTop = a.v * dims.height * scale - a.y;
    } else f.scrollTo(0, 0);
  }, [scale]);
  useEffect(() => {
    const f = frame.current;
    const wheel = (e) => {
      if (e.ctrlKey || e.metaKey) return;
      e.preventDefault();
      magnify(
        (scale || fit()) * Math.exp(-e.deltaY * 0.002),
        e.clientX,
        e.clientY,
      );
    };
    f.addEventListener("wheel", wheel, { passive: false });
    return () => f.removeEventListener("wheel", wheel);
  });
  function start(e) {
    const f = frame.current;
    if (gesture.current?.points.size === 2) return;
    if (!gesture.current)
      gesture.current = {
        points: new Map(),
        x: e.clientX,
        y: e.clientY,
        left: f.scrollLeft,
        top: f.scrollTop,
      };
    const g = gesture.current;
    f.setPointerCapture(e.pointerId);
    g.points.set(e.pointerId, e);
    if (g.points.size === 2) {
      g.pinched = true;
      const [a, b] = g.points.values();
      g.distance = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
      g.initial = scale || fit();
    }
  }
  function move(e) {
    const g = gesture.current;
    if (!g?.points.has(e.pointerId)) return;
    g.points.set(e.pointerId, e);
    if (g.distance && g.points.size === 2) {
      const [a, b] = g.points.values();
      magnify(
        (g.initial * Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)) /
          g.distance,
        (a.clientX + b.clientX) / 2,
        (a.clientY + b.clientY) / 2,
      );
    } else if (scale && !g.distance) {
      frame.current.scrollTo(g.left + g.x - e.clientX, g.top + g.y - e.clientY);
    }
  }
  function end(e) {
    const g = gesture.current;
    if (!g?.points.delete(e.pointerId)) return;
    if (g.points.size) {
      // Keep the remaining finger anchored to the magnified image.
      const [point] = g.points.values();
      g.distance = 0;
      g.x = point.clientX;
      g.y = point.clientY;
      g.left = frame.current.scrollLeft;
      g.top = frame.current.scrollTop;
      return;
    }
    gesture.current = null;
    if (g.pinched) return;
    const dx = e.clientX - g.x,
      dy = e.clientY - g.y;
    if (!scale && Math.abs(dx) > Math.max(48, Math.abs(dy) * 1.6))
      step(dx > 0 ? -1 : 1);
    else if (Math.hypot(dx, dy) < 5 && dims)
      magnify(scale ? 0 : 1, e.clientX, e.clientY);
  }
  return (
    <>
      <div className="lensTools">
        <span>{dims && dims.width + " × " + dims.height}</span>
        <button aria-pressed={!scale} onClick={() => zoom(0)}>
          Fit
        </button>
        <button aria-pressed={scale === 1} onClick={() => magnify(1)}>
          100%
        </button>
        <button aria-label="Zoom out" onClick={() => magnify(scale / 1.4)}>
          <Minus />
        </button>
        <button
          aria-label="Zoom in"
          onClick={() => magnify((scale || fit()) * 1.4)}
        >
          <Plus />
        </button>
      </div>
      <div
        className={"lens " + (scale ? "zoomed" : "")}
        ref={frame}
        style={scale ? { "--w": dims.width * scale + "px" } : {}}
        tabIndex={0}
        role="region"
        aria-label="Artwork. Use plus or minus to zoom, arrow keys to pan and zero to fit."
        onKeyDown={(e) => {
          if (e.ctrlKey || e.metaKey || e.altKey) return;
          if (e.key === "0") zoom(0);
          else if (["+", "="].includes(e.key)) magnify((scale || fit()) * 1.4);
          else if (e.key === "-") magnify(scale / 1.4);
          else return;
          e.preventDefault();
        }}
        onPointerDown={(e) => {
          if (!e.target.closest("button")) start(e);
        }}
        onPointerMove={move}
        onPointerUp={end}
        onPointerCancel={() => (gesture.current = null)}
      >
        <Original
          url={url}
          preview={preview}
          alt={title}
          ready={(img) => {
            size({ width: img.naturalWidth, height: img.naturalHeight });
            if (
              !origin ||
              matchMedia("(prefers-reduced-motion: reduce)").matches
            )
              return;
            const r = img.getBoundingClientRect(),
              o = origin.current;
            origin.current = null;
            const start =
              o && r.width
                ? "translate(" +
                  (o.x + o.width / 2 - r.x - r.width / 2) +
                  "px," +
                  (o.y + o.height / 2 - r.y - r.height / 2) +
                  "px) scale(" +
                  Math.min(1, o.width / r.width, o.height / r.height) +
                  ")"
                : "scale(.975)";
            img.animate(
              [
                { transform: start, opacity: 0.45 },
                { transform: "none", opacity: 1 },
              ],
              { duration: o ? 460 : 230, easing: "cubic-bezier(.16,.82,.2,1)" },
            );
          }}
        />
      </div>
    </>
  );
}
export default function Viewer({
  origin,
  scope,
  art: a,
  variant,
  change,
  close,
  data,
}) {
  const ref = useRef(),
    [details, toggle] = useState(false),
    [copied, copy] = useState(""),
    [magnified, setMagnified] = useState(false);
  useEffect(() => {
    const el = ref.current;
    let timer;
    function wake() {
      el.classList.remove("quiet");
      clearTimeout(timer);
      timer = setTimeout(() => el.classList.add("quiet"), 3000);
    }
    const events = [
      "pointermove",
      "pointerdown",
      "keydown",
      "focusin",
      "wheel",
    ];
    events.forEach((k) => el.addEventListener(k, wake));
    wake();
    return () => {
      clearTimeout(timer);
      events.forEach((k) => el.removeEventListener(k, wake));
    };
  }, [a, variant]);
  const index = scope.indexOf(a),
    urls = versions(a),
    url = urls[variant] || urls[0];
  function step(d) {
    change(scope[(index + d + scope.length) % scope.length], 0);
  }
  useLayoutEffect(() => {
    const el = ref.current,
      previous = document.activeElement,
      y = scrollY;
    el.showModal();
    return () => {
      el.close();
      previous?.focus({ preventScroll: true });
      scrollTo({ top: y, behavior: "instant" });
      // A history traversal can refocus the fragment after the dialog closes.
      requestAnimationFrame(() => {
        if (
          previous?.isConnected &&
          previous.matches(".row, .see") &&
          document.activeElement?.matches("body, #archive, #prints")
        ) {
          previous.focus({ preventScroll: true });
          scrollTo({ top: y, behavior: "instant" });
        }
      });
    };
  }, []);
  useEffect(() => {
    copy("");
    toggle(false);
  }, [url]);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => copy(""), 3000);
    return () => clearTimeout(timer);
  }, [copied]);
  return (
    <dialog
      ref={ref}
      aria-label={a.title}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onKeyDown={(e) => {
        if (
          ref.current?.querySelector(".zoomed") ||
          e.ctrlKey ||
          e.altKey ||
          e.metaKey ||
          e.target.tagName === "SELECT"
        )
          return;
        if (["ArrowLeft", "ArrowRight"].includes(e.key)) {
          e.preventDefault();
          step(e.key === "ArrowLeft" ? -1 : 1);
        }
      }}
    >
      <div className="viewer">
        <div className="vhead">
          <strong aria-live="polite" aria-atomic="true">
            {a.title}
            <span className="sr-only">
              , piece {index + 1} of {scope.length}, version{" "}
              {urls.indexOf(url) + 1} of {urls.length}
            </span>
          </strong>
          <button
            aria-label="Details"
            aria-expanded={details}
            onClick={() => toggle(!details)}
          >
            <Info />
          </button>
          {import.meta.env.MODE !== "portable" && (
            <button
              aria-label="Copy link"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(
                    new URL(workHref(a.id, urls.indexOf(url)), location.href)
                      .href,
                  );
                  copy("Copied");
                } catch {
                  copy("Select your address bar to copy");
                }
              }}
            >
              <Link2 />
            </button>
          )}
          <button aria-label="Close" onClick={close}>
            <X />
          </button>
          <span className="copy-feedback" role="status">
            {copied}
          </span>
        </div>
        {details && (
          <div
            className="notes"
            tabIndex={0}
            role="region"
            aria-label="Artwork details"
          >
            <p>{[a.format, a.year, a.medium].filter(Boolean).join(" · ")}</p>
            <p>{a.description}</p>
            <p>{a.tags.join(" / ")}</p>
            {a.category.map((c) => {
              const t = palette(data.meta, c);
              return (
                <span key={c}>
                  <i style={{ background: t.color }} />
                  {t.label}{" "}
                </span>
              );
            })}
          </div>
        )}
        <Lens
          origin={origin}
          key={url}
          {...{
            url: data.media?.[url]?.url || url,
            preview: thumb(data.media || {}, url),
            title: a.title,
            step,
            setMagnified,
          }}
        />
        <div className="vfoot">
          <button
            disabled={magnified}
            aria-label="Previous piece"
            onClick={() => step(-1)}
          >
            <ArrowLeft />
          </button>
          <small>
            {pad(index + 1)} / {pad(scope.length)}
          </small>
          <div className="plates">
            {urls.length > 1 &&
              urls.map((u, j) => (
                <button
                  key={j}
                  aria-label={j ? "Alternate " + j : "Main image"}
                  aria-pressed={u === url}
                  onClick={() => change(a, j)}
                >
                  <img alt="" src={thumb(data.media || {}, u)} />
                </button>
              ))}
          </div>
          <button
            disabled={magnified}
            aria-label="Next piece"
            onClick={() => step(1)}
          >
            <ArrowRight />
          </button>
        </div>
      </div>
    </dialog>
  );
}
