import { useState, useRef, useEffect } from "react";
import Cover from "./Cover";
import { Print } from "./Prints";
import Archive from "./Archive";
import Viewer from "./Viewer";
import { currentWork, workHref } from "./routes";
export default function App({ data }) {
  const { meta, artworks, media = {} } = data;
  const [moving, setMoving] = useState(
    () =>
      meta.motion !== "pause" &&
      !matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const lineup = meta.exhibitions?.length
    ? meta.exhibitions
    : artworks
        .filter((a) => a.featured || a.id === meta.heroArtId)
        .sort(
          (a, b) =>
            Number(b.id === meta.heroArtId) - Number(a.id === meta.heroArtId),
        )
        .slice(0, 3)
        .map((a) => ({ id: a.id, paper: "#e8e7de", pair: [0, 1] }));
  const selected = lineup
    .map((s) => artworks.find((a) => a.id === s.id))
    .filter(Boolean);
  const [hash, update] = useState(currentWork),
    scope = useRef(artworks),
    origin = useRef(null);
  const [, id, v] = hash.split("/"),
    art = hash.startsWith("#work/") && artworks.find((a) => a.id === id);
  useEffect(() => {
    document.title = art
      ? art.title + " — " + meta.name
      : meta.name + " — " + (meta.heroNote || "Graphic Designer");
  }, [art, meta]);
  useEffect(() => {
    function sync() {
      update(currentWork());
      if (location.hash === "#explore")
        document.querySelector("#archive").scrollIntoView();
    }
    sync();
    window.addEventListener("hashchange", sync);
    window.addEventListener("popstate", sync);
    return () => {
      window.removeEventListener("hashchange", sync);
      window.removeEventListener("popstate", sync);
    };
  }, []);
  function change(a, v) {
    history.replaceState(history.state, "", workHref(a.id, v));
    update(currentWork());
  }
  function open(set, a, v, source) {
    origin.current = source?.getBoundingClientRect();
    scope.current = set;
    history.pushState({ viewer: true }, "", workHref(a.id, v));
    update(currentWork());
  }
  function close() {
    if (history.state?.viewer) history.back();
    else {
      history.replaceState(
        null,
        "",
        location.pathname.startsWith("/work/") ? "/#archive" : "#archive",
      );
      update(location.hash);
      requestAnimationFrame(() => document.querySelector("#archive").focus());
    }
  }
  return (
    <main data-still={!moving}>
      <a className="skip" href="#archive">
        Skip to index
      </a>
      <Cover
        cover={media[meta.cover]?.url || meta.cover}
        onMotion={setMoving}
        moving={moving}
        viewing={!!art}
        meta={meta}
        count={artworks.length}
        selected={selected.length > 0}
      />
      <section id="prints" tabIndex={-1} aria-label="Selected work">
        {selected.map((work, i) => (
          <Print
            moving={moving && !art}
            speed={meta.speed ?? 1}
            key={work.id + JSON.stringify(lineup[i].pair)}
            {...{
              work,
              i,
              media,
              show: lineup.find((s) => s.id === work.id),
              total: selected.length,
              open: (a, v, source) => open(selected, a, v, source),
            }}
          />
        ))}
      </section>
      <Archive moving={moving && !art} data={data} open={open} />
      {art && (
        <Viewer
          origin={moving ? origin : null}
          {...{
            art,
            variant: Number(v) || 0,
            scope: scope.current.includes(art) ? scope.current : artworks,
            change,
            close,
            data,
          }}
        />
      )}
    </main>
  );
}
