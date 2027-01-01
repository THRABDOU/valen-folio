import Atmosphere from "./Atmosphere";
import { useState } from "react";
import lettering from "./ike.svg?inline";
import { ArrowUpRight, ArrowUp, Plus, Minus } from "lucide-react";
import { thumb, pad } from "./Prints";
import "./archive.css";
import { workHref } from "./routes";
export function palette(meta, id) {
  return (
    meta.themes.find((t) => t.id === id) || {
      label: id === "deep-blue" ? "Deep Blue" : id,
      color: "#0645b4",
    }
  );
}
const unique = (values) => [...new Set(values)];
export default function Archive({ moving, data, open }) {
  const { artworks, meta, media = {} } = data;
  const [format, kind] = useState(""),
    [tag, label] = useState(""),
    [color, ink] = useState(""),
    [sort, order] = useState("Newest first"),
    [peek, show] = useState(),
    [hover, hint] = useState("");
  const formats = unique(artworks.map((a) => a.format)),
    tags = unique(artworks.flatMap((a) => a.tags)).sort();
  const colors = unique(artworks.flatMap((a) => a.category)).sort(
    (a, b) =>
      meta.themes.findIndex((t) => t.id === a) -
      meta.themes.findIndex((t) => t.id === b),
  );
  const subset = artworks.filter(
    (a) => (!format || a.format === format) && (!tag || a.tags.includes(tag)),
  );
  const result = subset.filter((a) => !color || a.category.includes(color));
  if (sort === "Newest first") result.reverse();
  if (sort === "A–Z") result.sort((a, b) => a.title.localeCompare(b.title));
  function reset() {
    kind("");
    label("");
    ink("");
    order("Newest first");
    show(null);
    hint("");
  }
  const chosen = hover || color;
  const n = chosen
    ? subset.filter((a) => a.category.includes(chosen)).length
    : result.length;
  return (
    <section id="archive" tabIndex={-1} aria-label="Artwork index">
      <div className="line">
        <h2>
          Index<sup>{pad(result.length)}</sup>
        </h2>
        <a href="#cover" aria-label="Back to cover">
          <ArrowUp />
        </a>
      </div>
      {artworks.length === 0 ? (
        <p className="empty">No published work yet.</p>
      ) : (
        <>
          <div className="filters">
            {["", ...formats].map((f) => (
              <button
                key={f}
                aria-pressed={f === format}
                onClick={() => kind(f)}
              >
                {f ? f + "s" : "All"}
              </button>
            ))}
            <select
              aria-label="Tag"
              value={tag}
              onChange={(e) => label(e.target.value)}
            >
              <option value="">All tags</option>
              {tags.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
            <select
              aria-label="Ink"
              value={color}
              onChange={(e) => ink(e.target.value)}
            >
              <option value="">All inks</option>
              {colors.map((c) => (
                <option key={c} value={c}>
                  {palette(meta, c).label}
                </option>
              ))}
            </select>
            <select
              aria-label="Sort"
              value={sort}
              onChange={(e) => order(e.target.value)}
            >
              {["Newest first", "Oldest first", "A–Z"].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </div>
          <div className="strip" role="group" aria-label="Filter by ink">
            {colors.map((c) => {
              const t = palette(meta, c);
              return (
                <button
                  key={c}
                  title={t.label}
                  aria-label={t.label}
                  aria-pressed={c === color}
                  style={{ "--paint": t.color }}
                  onPointerEnter={(e) => e.pointerType === "mouse" && hint(c)}
                  onPointerLeave={() => hint("")}
                  onFocus={() => hint(c)}
                  onBlur={() => hint("")}
                  onClick={() => {
                    ink(c === color ? "" : c);
                    hint("");
                  }}
                />
              );
            })}
          </div>
          <div className="line report">
            <span aria-live="polite">
              {chosen && palette(meta, chosen).label + " / "}
              {n} {n === 1 ? "piece" : "pieces"}
            </span>
            <button onClick={reset}>Reset filters</button>
          </div>
          {!result.length && (
            <p className="empty" role="status">
              No work matches these filters.
            </p>
          )}
          {result.map((a) => (
            <div
              className="entry"
              key={a.id}
              onPointerMove={(e) => {
                if (e.pointerType === "mouse")
                  e.currentTarget.style.setProperty(
                    "--slide",
                    (e.clientX / innerWidth - 0.5) * 16 + "vw",
                  );
              }}
            >
              <a
                className="row"
                href={workHref(a.id)}
                onClick={(e) => {
                  if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
                  e.preventDefault();
                  open(
                    result,
                    a,
                    0,
                    e.currentTarget
                      .closest(".entry")
                      .querySelector(".preview") ||
                      e.currentTarget.querySelector("img"),
                  );
                }}
                onMouseEnter={() => {
                  if (matchMedia("(hover:hover)").matches) show(a);
                }}
                onMouseLeave={() => {
                  if (matchMedia("(hover:hover)").matches) show(null);
                }}
                onFocus={(e) => {
                  if (e.currentTarget.matches(":focus-visible")) show(a);
                }}
                onBlur={() => show(null)}
              >
                <small>{pad(artworks.indexOf(a) + 1)}</small>
                <img loading="lazy" alt="" src={thumb(media, a.imageUrl)} />
                <span>{a.title.replace(/\s+,/g, ", ")}</span>
                <small>{a.format}</small>
                <ArrowUpRight />
              </a>
              <button
                className="expand"
                aria-label={"Preview " + a.title}
                aria-expanded={peek === a}
                onClick={() => show(peek === a ? null : a)}
              >
                {peek === a ? <Minus /> : <Plus />}
              </button>
              {peek === a && (
                <img
                  className="preview"
                  decoding="async"
                  alt={a.title}
                  src={thumb(media, a.imageUrl, 480)}
                />
              )}
            </div>
          ))}
        </>
      )}
      <footer>
        <Atmosphere kind="return" moving={moving} speed={meta.speed} />
        <p>{meta.footerQuote}</p>
        <a
          className="closing"
          href="#cover"
          aria-label="Return to the beginning"
        >
          <img src={lettering} width="490" height="264" alt="IKE" />
        </a>
        <div>
          <span>{meta.tagline}</span>
          {meta.instagramUrl && (
            <a href={meta.instagramUrl} target="_blank" rel="noreferrer">
              Instagram <ArrowUpRight size={18} />
            </a>
          )}
          <a href="#cover">
            Back to top <ArrowUp size={20} />
          </a>
        </div>
      </footer>
    </section>
  );
}
