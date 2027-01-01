import Atmosphere from "./Atmosphere";
import { useState, useRef, useEffect } from "react";
import { ArrowUpRight, MoveHorizontal } from "lucide-react";
import "./prints.css";
export const pad = (n) => String(n).padStart(2, "0");
export const versions = (a) =>
  [a.imageUrl, ...(a.gallery || [])].filter(Boolean);
export function thumb(media, url, size = 96) {
  return media[url]?.thumbs[size] || url;
}
export function Original({ url, alt, ready, preview }) {
  const [status, set] = useState("Loading original…"),
    [attempt, retry] = useState(0);
  return (
    <>
      {status && (
        <span
          role="status"
          className="loading"
          style={
            preview ? { backgroundImage: 'url("' + preview + '")' } : undefined
          }
        >
          {status === "Failed" ? (
            <button
              onClick={() => {
                set("Loading original…");
                retry(attempt + 1);
              }}
            >
              Original unavailable · Retry
            </button>
          ) : (
            <span>{status}</span>
          )}
        </span>
      )}
      <img
        key={attempt}
        className="original"
        data-ready={!status}
        src={url}
        alt={alt}
        style={{ visibility: status ? "hidden" : "visible" }}
        draggable="false"
        onError={() => set("Failed")}
        onLoad={async (e) => {
          const img = e.currentTarget;
          try {
            await img.decode();
            if (img.isConnected) {
              set("");
              ready?.(img);
            }
          } catch {
            if (img.isConnected) set("Failed");
          }
        }}
      />
    </>
  );
}
function contrast(hex) {
  const [r, g, b] = hex
    .match(/[\da-f]{2}/gi)
    .map((s) => Math.pow((parseInt(s, 16) / 255 + 0.055) / 1.055, 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.19 ? "#101012" : "#f8f3dd";
}
export function Print({ moving, speed, show, work: a, media, i, total, open }) {
  const ref = useRef(),
    urls = versions(a);
  const [first, second] = show.pair,
    [picked, choose] = useState(first),
    [split, set] = useState(68),
    [visibility, setVisibility] = useState("unseen");
  const seen = visibility !== "unseen";
  const current = urls[picked] ? picked : 0,
    other = current === first ? second : first;
  const front = urls[current],
    back = urls[other],
    sheet = urls.find((u) => u !== front && u !== back) || back;
  const ratio = (u) =>
    media[u]
      ? media[u].width / media[u].height
      : a.format === "banner"
        ? 1.6
        : 0.8;
  const aspect = ratio(front),
    compare = back && !show.toggle && Math.abs(aspect - ratio(back)) < 0.002;
  useEffect(() => {
    let entered = false;
    const io = new IntersectionObserver(
      ([entry]) => {
        setVisibility(
          entry.isIntersecting ? "visible" : entered ? "away" : "unseen",
        );
        if (!entry.isIntersecting) entry.target.classList.remove("in");
        else if (!entered) {
          entry.target.classList.add("in");
          entered = true;
        }
      },
      { rootMargin: "-1px" },
    );
    io.observe(ref.current);
    return () => io.disconnect();
  }, []);
  const drag = useRef(null);
  function point(e, finish = false) {
    const start = drag.current;
    if (!start || start.id !== e.pointerId) return;
    const dx = Math.abs(e.clientX - start.x),
      dy = Math.abs(e.clientY - start.y);
    if (!start.active && dy > dx && dy > 5) {
      drag.current = null;
      return;
    }
    if (!finish && dx < 5 && !start.active) return;
    start.active = true;
    set(
      Math.max(
        0,
        Math.min(
          100,
          Math.round(((e.clientX - start.left) * 100) / start.width),
        ),
      ),
    );
    if (finish) drag.current = null;
  }
  const title = a.title.trim(),
    shelter = /^a shelter for two$/i.test(title),
    ash = /^a taste of ash$/i.test(title),
    awake = /^awaken$/i.test(title);
  const kind =
    show.atmosphere ||
    (awake ? "optical" : shelter ? "rain" : ash ? "fire" : "paper");
  return (
    <article
      data-seen={seen}
      data-scene={kind}
      data-frame={show.frame || "layered"}
      ref={ref}
      style={{
        "--paper": show.paper,
        "--ink": contrast(show.paper),
        "--aspect": aspect,
      }}
      className={
        ash
          ? "ash"
          : shelter
            ? "shelter"
            : awake
              ? "awake"
              : i % 2
                ? "reverse"
                : ""
      }
    >
      <Atmosphere kind={kind} moving={moving} speed={speed} />
      <div className="art" style={{ aspectRatio: aspect }}>
        {seen && sheet && show.frame !== "single" && (
          <img
            className="sheet"
            src={thumb(media, sheet, 480)}
            alt=""
            loading="lazy"
          />
        )}
        <div className="pair" style={{ "--split": split + "%" }}>
          {visibility === "visible" && front ? (
            <>
              {compare && (
                <Original
                  key={back}
                  preview={thumb(media, back)}
                  url={media[back]?.url || back}
                  alt={a.title + " version " + (other + 1)}
                />
              )}
              <div className={compare ? "cut" : "whole"}>
                <Original
                  key={front}
                  preview={thumb(media, front)}
                  url={media[front]?.url || front}
                  alt={a.title + " version " + (current + 1)}
                />
              </div>
            </>
          ) : seen ? (
            <img loading="lazy" src={thumb(media, front, 480)} alt="" />
          ) : null}
          {compare && (
            <>
              <div
                className="touchSplit"
                aria-hidden
                onPointerDown={(e) => {
                  if (!e.isPrimary) {
                    drag.current = null;
                    return;
                  }
                  const { width, left } =
                    e.currentTarget.getBoundingClientRect();
                  drag.current = {
                    width,
                    left,
                    id: e.pointerId,
                    x: e.clientX,
                    y: e.clientY,
                  };
                  e.currentTarget.setPointerCapture(e.pointerId);
                }}
                onPointerMove={(e) => point(e)}
                onPointerUp={(e) => point(e, true)}
                onPointerCancel={() => (drag.current = null)}
              />
              <span className="rule">
                <MoveHorizontal size={23} />
              </span>
              <input
                aria-label={"Compare inks for " + a.title}
                aria-valuetext={
                  split +
                  "% version " +
                  (current + 1) +
                  ", " +
                  (100 - split) +
                  "% version " +
                  (other + 1)
                }
                type="range"
                value={split}
                onChange={(e) => set(+e.target.value)}
              />
            </>
          )}
        </div>
      </div>
      <div className="legend">
        <span>
          {pad(i + 1)} / {pad(total)}
        </span>
        <i />
        {a.format}　{a.year}
      </div>
      <h2 className={title.length > 12 && !shelter && !ash ? "long" : ""}>
        {shelter ? (
          <>
            A shelter <em>for two</em>
          </>
        ) : ash ? (
          <>
            A taste{" "}
            <span>
              <em>of</em> ash
            </span>
          </>
        ) : (
          title
        )}
      </h2>
      <div className="actions">
        {awake && a.description && (
          <p>
            {a.description.slice(0, 1) + a.description.slice(1).toLowerCase()}
          </p>
        )}
        {urls.length > 1 && (
          <div className="plates">
            <span>{compare ? "Compare inks" : "Versions"}</span>
            {urls.map((url, j) => (
              <button
                key={j}
                aria-label={"Select version " + (j + 1)}
                aria-pressed={current === j}
                onClick={() => {
                  choose(j);
                  set(68);
                }}
              >
                {seen && <img loading="lazy" src={thumb(media, url)} alt="" />}
              </button>
            ))}
          </div>
        )}
        <button
          className="see"
          aria-haspopup="dialog"
          aria-label={"View full piece, " + a.title}
          onClick={() =>
            open(
              a,
              compare && split === 0 ? other : current,
              ref.current.querySelector(".pair"),
            )
          }
        >
          View full piece <ArrowUpRight />
        </button>
      </div>
    </article>
  );
}
