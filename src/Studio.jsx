import { useState, useRef, useEffect } from "react";
import "./studio.css";
async function api(route, body = {}) {
  const file = body instanceof File;
  const r = await fetch("/api/" + route, {
    method: "POST",
    headers: {
      "X-Studio": "1",
      "Content-Type": file ? "application/octet-stream" : "application/json",
    },
    body: file ? body : JSON.stringify(body),
  });
  if (!r.ok) throw Error(await r.text());
  if (r.status !== 204) return r.json();
}
function Upload({ label, apply, run }) {
  const [local, set] = useState();
  useEffect(
    () => () => {
      if (local) URL.revokeObjectURL(local);
    },
    [local],
  );
  return (
    <label>
      {label}
      {local && <img src={local} alt="Local selection" />}
      <input
        type="file"
        accept="image/png,image/jpeg,image/webp"
        onChange={(e) => {
          const file = e.target.files[0];
          if (!file) return;
          e.target.value = "";
          set(URL.createObjectURL(file));
          run(async () => {
            if (file.size > 48 * 1024 * 1024)
              throw Error("Keep files over 48 MiB offline for hosting review.");
            const media = await api("upload", file);
            const bytes = new Uint8Array(
              await crypto.subtle.digest("SHA-256", await file.arrayBuffer()),
            );
            if (
              file.size !== media.bytes ||
              Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join(
                "",
              ) !== media.sha256
            )
              throw Error("Upload mismatch. Try again.");
            apply(media);
            set(null);
            return (
              "Original verified · " +
              media.width +
              " × " +
              media.height +
              " · " +
              media.bytes +
              " bytes. Review metadata before publishing."
            );
          });
        }}
      />
    </label>
  );
}
const draftKey = "ike.studio.draft.v1";
export default function Studio({ token }) {
  const [state, set] = useState(),
    [busy, lock] = useState(false),
    [msg, say] = useState("Connecting…"),
    [selected, select] = useState("profile"),
    [size, resize] = useState(0);
  const [undoKey, bump] = useState(0);
  const [draft, remember] = useState(null);
  const drag = useRef(null);
  const frame = useRef(),
    undo = useRef([]);
  async function run(fn) {
    lock(true);
    say("Working…");
    try {
      say((await fn()) || "");
    } catch (e) {
      say(e.message);
    } finally {
      lock(false);
    }
  }
  useEffect(() => {
    run(async () => {
      if (token) await api("session", { token });
      const current = await api("data");
      set(current);
      const stored = sessionStorage.getItem(draftKey);
      if (stored) remember(JSON.parse(stored));
    });
  }, []);
  function send() {
    frame.current?.contentWindow.postMessage(
      { draft: state.data },
      location.origin,
    );
  }
  useEffect(() => {
    if (size) send();
  }, [state, size]);
  if (!state)
    return (
      <p className="studio" role="status">
        {msg}
      </p>
    );
  const { data, revision } = state,
    { artworks: works, meta: m } = data,
    shows = m.exhibitions,
    a = works.find((x) => x.id === selected);
  function edit(fn) {
    undo.current.push(structuredClone(data));
    if (undo.current.length > 40) undo.current.shift();
    fn();
    set({ ...state });
    say("Unsaved changes");
  }
  function clearDraft() {
    sessionStorage.removeItem(draftKey);
    remember(null);
  }
  function dropTarget(items, index) {
    return {
      onDragOver(e) {
        if (drag.current?.items !== items) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = "move";
        e.currentTarget.classList.add("drop-target");
      },
      onDragLeave(e) {
        if (!e.currentTarget.contains(e.relatedTarget))
          e.currentTarget.classList.remove("drop-target");
      },
      onDrop(e) {
        e.preventDefault();
        e.currentTarget.classList.remove("drop-target");
        const from = drag.current;
        drag.current = null;
        if (busy || from?.items !== items || from.index === index) return;
        edit(() => items.splice(index, 0, items.splice(from.index, 1)[0]));
      },
    };
  }
  function handle(items, index) {
    return (
      <span
        className="grip"
        aria-hidden
        draggable
        title="Drag to reorder"
        onDragStart={(e) => {
          if (busy) return e.preventDefault();
          drag.current = { items, index };
          e.dataTransfer.effectAllowed = "move";
          e.dataTransfer.setData("text/plain", String(index));
        }}
        onDragEnd={() => {
          drag.current = null;
          document
            .querySelectorAll(".studio .drop-target")
            .forEach((el) => el.classList.remove("drop-target"));
        }}
      >
        ⠿
      </span>
    );
  }
  function field(o, k, label, type = "text") {
    return (
      <label>
        {label}
        <input
          type={type}
          value={o[k] ?? ""}
          onChange={(e) =>
            edit(
              () =>
                (o[k] = type === "number" ? +e.target.value : e.target.value),
            )
          }
        />
      </label>
    );
  }
  function move(arr, i, d) {
    let j = i + d;
    return (
      <button
        disabled={!arr[j]}
        aria-label={d < 0 ? "Move earlier" : "Move later"}
        onClick={() =>
          edit(() => {
            [arr[i], arr[j]] = [arr[j], arr[i]];
          })
        }
      >
        {d < 0 ? "↑" : "↓"}
      </button>
    );
  }
  function upload(label, change) {
    return (
      <Upload
        {...{ label, run }}
        apply={(media) =>
          edit(() => {
            (data.media ??= {})[media.url] = media;
            change(media.url);
          })
        }
      />
    );
  }
  const used = new Set([
    m.cover,
    ...works.flatMap((w) => [w.imageUrl, ...(w.gallery || [])]),
  ]);
  const retained = Object.keys(data.media || {}).filter(
    (url) => !used.has(url),
  );
  const options = works.map((w) => (
    <option key={w.id} value={w.id}>
      {w.title}
    </option>
  ));
  function resetPair() {
    const s = shows.find((s) => s.id === selected);
    if (s) s.pair = [0, 1];
  }
  return (
    <main className="studio">
      <header>
        <strong>IKE / Studio</strong>
        <span role="status">{msg}</span>
        <button
          disabled={busy || !undo.current.length}
          onClick={() => {
            bump(undoKey + 1);
            set({ revision, data: undo.current.pop() });
            say("Undo applied · Save to keep");
          }}
        >
          Undo
        </button>
        <button
          disabled={busy}
          onClick={() =>
            run(async () => {
              const result = await api("save", state);
              set({ ...state, ...result });
              if (draft?.revision === revision) clearDraft();
              return "Saved locally.";
            })
          }
        >
          Save locally
        </button>
        <button
          disabled={busy}
          onClick={() =>
            run(async () => {
              await api("logout");
              clearDraft();
              set(null);
              return "Signed out. Restart the launcher to sign in.";
            })
          }
        >
          Sign out
        </button>
      </header>
      <fieldset disabled={busy}>
        <aside>
          <button onClick={() => select("profile")}>
            Profile & exhibitions
          </button>
          <button
            onClick={() =>
              edit(() => {
                const id = "a" + Date.now();
                works.push({
                  id,
                  title: "Untitled",
                  tags: [],
                  category: [],
                  year: new Date().getFullYear(),
                  format: "poster",
                  imageUrl: "",
                  gallery: [],
                });
                select(id);
              })
            }
          >
            + Add artwork
          </button>
          {works.map((w, i) => (
            <div className="catalog-item" key={w.id} {...dropTarget(works, i)}>
              {handle(works, i)}
              <button
                aria-pressed={selected === w.id}
                onClick={() => select(w.id)}
              >
                {w.title || "Untitled"}
              </button>
            </div>
          ))}
        </aside>
        <section key={selected}>
          <div className="draft-tools">
            <button
              onClick={() =>
                run(() => {
                  const snapshot = {
                    data: structuredClone(data),
                    revision,
                    time: Date.now(),
                  };
                  sessionStorage.setItem(draftKey, JSON.stringify(snapshot));
                  remember(snapshot);
                  return "Draft kept in this tab.";
                })
              }
            >
              {draft ? "Update draft" : "Keep draft"}
            </button>
            {draft && (
              <>
                <button
                  disabled={revision !== draft.revision}
                  onClick={() => {
                    edit(() =>
                      Object.assign(data, structuredClone(draft.data)),
                    );
                    select("profile");
                    bump(undoKey + 1);
                  }}
                >
                  Restore draft
                </button>
                <button
                  onClick={() => {
                    if (
                      confirm(
                        "Discard the stored draft? Your current edits will stay open.",
                      )
                    )
                      clearDraft();
                  }}
                >
                  Discard draft
                </button>
                <small>
                  {revision !== draft.revision
                    ? "Saved work changed since this draft. Restore is disabled."
                    : "Stored at " +
                      new Date(draft.time).toLocaleTimeString() +
                      ". Save, sign out or close this tab to clear it."}
                </small>
              </>
            )}
          </div>
          <p>
            Save here, then review the changes and publishing instructions in
            doc/deployment-guide.md. Every uploaded file may become public,
            including its GPS and other metadata.
          </p>
          <div>
            <button onClick={() => resize(390)}>Phone preview</button>
            <button onClick={() => resize(1320)}>Desktop preview</button>
          </div>
          {a ? (
            <>
              <h2>{a.title}</h2>
              <div>
                Collection order {works.indexOf(a) + 1} / {works.length}{" "}
                {move(works, works.indexOf(a), -1)}
                {move(works, works.indexOf(a), 1)}
              </div>
              {field(a, "title", "Title")}
              {field(a, "year", "Year", "number")}
              {field(a, "medium", "Medium")}
              <label>
                Description
                <textarea
                  value={a.description || ""}
                  onChange={(e) => edit(() => (a.description = e.target.value))}
                />
              </label>
              <label>
                Format
                <select
                  value={a.format}
                  onChange={(e) => edit(() => (a.format = e.target.value))}
                >
                  {["poster", "banner", "logo", "mockup", "other"].map((f) => (
                    <option key={f}>{f}</option>
                  ))}
                </select>
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={!!a.featured}
                  onChange={() => edit(() => (a.featured = !a.featured))}
                />{" "}
                Featured fallback
              </label>
              <label>
                Tags, comma separated
                <input
                  key={undoKey}
                  defaultValue={a.tags.join(", ")}
                  onChange={(e) =>
                    edit(
                      () =>
                        (a.tags = e.target.value
                          .split(",")
                          .map((x) => x.trim())
                          .filter(Boolean)),
                    )
                  }
                />
              </label>
              <details>
                <summary>Inks · {a.category.join(", ")}</summary>
                {[...m.themes, { id: "deep-blue", label: "Deep Blue" }].map(
                  (t) => (
                    <label key={t.id}>
                      <input
                        type="checkbox"
                        checked={a.category.includes(t.id)}
                        onChange={(e) =>
                          edit(
                            () =>
                              (a.category = e.target.checked
                                ? [...a.category, t.id]
                                : a.category.filter((c) => c !== t.id)),
                          )
                        }
                      />{" "}
                      {t.label}
                    </label>
                  ),
                )}
              </details>
              {[a.imageUrl, ...(a.gallery || [])].map((url, i) => (
                <div key={url + i}>
                  <h3>{i ? "Alternate " + i : "Main image"}</h3>
                  {url && (
                    <a href={url} target="_blank" rel="noreferrer">
                      <img
                        src={data.media?.[url]?.thumbs?.[480] || url}
                        alt="Inspect current file"
                      />
                    </a>
                  )}
                  {upload(url ? "Replace original" : "Upload original", (u) =>
                    i ? (a.gallery[i - 1] = u) : (a.imageUrl = u),
                  )}
                  {i > 0 && (
                    <>
                      {move(a.gallery, i - 1, -1)}
                      {move(a.gallery, i - 1, 1)}
                      <button
                        onClick={() =>
                          edit(() => {
                            a.gallery.splice(i - 1, 1);
                            resetPair();
                          })
                        }
                      >
                        Remove alternate
                      </button>
                    </>
                  )}
                </div>
              ))}
              {upload("Add alternate", (u) => (a.gallery ??= []).push(u))}
              <button
                onClick={() => {
                  if (
                    confirm(
                      "Remove " +
                        a.title +
                        " from the portfolio? Media files will be retained.",
                    )
                  )
                    edit(() => {
                      works.splice(works.indexOf(a), 1);
                      m.exhibitions = shows.filter((s) => s.id !== a.id);
                      if (m.heroArtId === a.id) m.heroArtId = "";
                      select("profile");
                    });
                }}
              >
                Delete artwork
              </button>
            </>
          ) : (
            <>
              {!!retained.length && (
                <details>
                  <summary>Review retained files ({retained.length})</summary>
                  <p>
                    Removed from this selection. Files are retained for
                    recovery. Review them before publishing.
                  </p>
                  {retained.map((url) => (
                    <a
                      style={{ display: "block", overflowWrap: "anywhere" }}
                      key={url}
                      href={url}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {url}
                    </a>
                  ))}
                </details>
              )}
              <h2>Profile</h2>
              {[
                "name",
                "heroNote",
                "tagline",
                "footerQuote",
                "instagramUrl",
              ].map((k, i) => (
                <div key={k}>
                  {field(
                    m,
                    k,
                    [
                      "Name",
                      "Hero subtitle",
                      "Tagline",
                      "Closing quote",
                      "Instagram URL",
                    ][i],
                  )}
                </div>
              ))}
              <label>
                Fallback hero
                <select
                  value={m.heroArtId}
                  onChange={(e) => edit(() => (m.heroArtId = e.target.value))}
                >
                  <option value="">Featured</option>
                  {options}
                </select>
              </label>
              {upload("Custom cover", (url) => (m.cover = url))}
              {m.cover && (
                <>
                  <img
                    src={data.media?.[m.cover]?.thumbs?.[480] || m.cover}
                    alt="Cover"
                  />
                  {["desktopX", "desktopY", "phoneX", "phoneY"].map((k) => (
                    <div key={k}>
                      {field(m, k, k + " focal point (%)", "range")}
                    </div>
                  ))}
                  <button onClick={() => edit(() => delete m.cover)}>
                    Restore black hole
                  </button>
                </>
              )}
              <h2>Black hole & motion</h2>
              <button
                onClick={() =>
                  edit(() => {
                    for (const key of [
                      "blueHue",
                      "redHue",
                      "heroScale",
                      "speed",
                      "startInk",
                      "motion",
                    ])
                      delete m[key];
                  })
                }
              >
                Reset disk settings
              </button>
              <label>
                Opening ink
                <select
                  value={m.startInk || "blue"}
                  onChange={(e) => edit(() => (m.startInk = e.target.value))}
                >
                  <option value="blue">Azure</option>
                  <option value="red">Vermilion</option>
                </select>
              </label>
              {[
                ["blueHue", "Azure hue shift", -90, 90, 0],
                ["redHue", "Vermilion hue shift", -90, 90, 0],
                ["heroScale", "Disk scale (%)", 75, 125, 100],
                ["speed", "Motion speed", 0.25, 1.5, 1],
              ].map(([key, name, min, max, v]) => (
                <label key={key}>
                  {name} · {m[key] ?? v}
                  <input
                    type="range"
                    min={min}
                    max={max}
                    step={key === "speed" ? 0.05 : 1}
                    value={m[key] ?? v}
                    onChange={(e) => edit(() => (m[key] = +e.target.value))}
                  />
                </label>
              ))}
              <label>
                Motion
                <select
                  value={m.motion || "system"}
                  onChange={(e) => edit(() => (m.motion = e.target.value))}
                >
                  <option value="system">Follow device</option>
                  <option value="pause">Start paused</option>
                </select>
              </label>
              <h2>Selected work</h2>
              <div className="order-list">
                {shows.map((s, i) => (
                  <div key={s.id} className="exhibit" {...dropTarget(shows, i)}>
                    {handle(shows, i)}
                    <span>{works.find((w) => w.id === s.id).title}</span>
                    {move(shows, i, -1)}
                    {move(shows, i, 1)}
                  </div>
                ))}
              </div>
              {shows.map((s, i) => {
                const work = works.find((w) => w.id === s.id),
                  versions = [work.imageUrl, ...(work.gallery || [])];
                return (
                  <div key={s.id}>
                    <h3>{work.title}</h3>
                    <button onClick={() => edit(() => shows.splice(i, 1))}>
                      Remove from selection
                    </button>
                    <label>
                      Atmosphere
                      <select
                        value={s.atmosphere || ""}
                        onChange={(e) =>
                          edit(() => (s.atmosphere = e.target.value))
                        }
                      >
                        <option value="">Automatic</option>
                        <option value="optical">Optical rings</option>
                        <option value="rain">Emerald rain</option>
                        <option value="fire">Embers</option>
                        <option value="paper">Paper</option>
                      </select>
                    </label>
                    <label>
                      Presentation
                      <select
                        value={s.frame || "layered"}
                        onChange={(e) => edit(() => (s.frame = e.target.value))}
                      >
                        <option value="layered">Layered prints</option>
                        <option value="single">Single print</option>
                        <option value="wide">Large print</option>
                      </select>
                    </label>
                    {field(s, "paper", "Paper", "color")}
                    {versions.length > 1 && (
                      <>
                        {[0, 1].map((j) => (
                          <label key={j}>
                            Plate {j + 1}
                            <select
                              value={s.pair[j]}
                              onChange={(e) =>
                                edit(() => {
                                  const n = +e.target.value;
                                  if (s.pair[1 - j] === n)
                                    s.pair[1 - j] = s.pair[j];
                                  s.pair[j] = n;
                                })
                              }
                            >
                              {versions.map((v, k) => (
                                <option key={k} value={k}>
                                  {k ? "Alternate " + k : "Main"}
                                </option>
                              ))}
                            </select>
                          </label>
                        ))}
                        <label>
                          <input
                            type="checkbox"
                            checked={!!s.toggle}
                            onChange={() => edit(() => (s.toggle = !s.toggle))}
                          />{" "}
                          Separate compositions (no slider)
                        </label>
                      </>
                    )}
                  </div>
                );
              })}
              <label>
                Add to selection
                <select
                  value=""
                  onChange={(e) =>
                    edit(() =>
                      shows.push({
                        id: e.target.value,
                        paper: "#e8e7de",
                        pair: [0, 1],
                      }),
                    )
                  }
                >
                  <option value="" disabled>
                    Choose a work
                  </option>
                  {options.filter((o) => !shows.some((s) => s.id === o.key))}
                </select>
              </label>
              <details>
                <summary>Ink library</summary>
                {m.themes.map((t) => (
                  <div key={t.id}>
                    {field(t, "label", t.id)}
                    {field(t, "color", "Ink", "color")}
                    {field(t, "family", "Family")}
                  </div>
                ))}
              </details>
            </>
          )}
        </section>
      </fieldset>
      {size > 0 && (
        <div className="proof">
          <button onClick={() => resize(0)}>Close preview</button>
          <iframe
            ref={frame}
            title="Draft"
            src="/"
            width={size}
            height={size === 390 ? 844 : 820}
            onLoad={send}
          />
        </div>
      )}
    </main>
  );
}
