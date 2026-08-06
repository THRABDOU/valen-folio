import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { Plus, Pencil, Trash2, X, Star, ArrowRight, Menu, Check, ImageOff, ChevronLeft, ChevronRight, Lock, ArrowUpDown } from "lucide-react";

/* ---------------------------------------------------------------
   TOKENS
   wall (bg)      #12151A  ink near-black, cool
   matte (card)   #F3EEE2  warm paper
   ink accent     #FF6A45  coral registration ink
   soft text      #B9BDB0  warm grey on wall
   swatch rail    coral / ochre / teal / violet / rose
----------------------------------------------------------------*/
const SWATCHES = ["#FF6A45", "#E3A73E", "#3FA79A", "#8D7CD8", "#E48FB0", "#6FA8D8"];

const STORAGE_KEY = "lanpus-portfolio-data";

const SEED_ARTWORKS = [
  { id: "a1", title: "Meridian", category: "Poster", year: 2025, medium: "Risograph print", imageUrl: "https://picsum.photos/seed/meridian-lanpus/1000/1300", description: "A two-colour riso poster built around a single typographic gesture — the letterforms bend along a horizon line that never quite resolves.", featured: true },
  { id: "a2", title: "Northbound", category: "Branding", year: 2025, medium: "Identity system", imageUrl: "https://picsum.photos/seed/northbound-lanpus/1200/1200", description: "Wordmark, grid and colour system for a fictional outdoor outfitter — built to survive everything from a tote bag to a trailhead sign.", featured: true },
  { id: "a3", title: "Split Frame", category: "Editorial", year: 2024, medium: "Magazine spread", imageUrl: "https://picsum.photos/seed/splitframe-lanpus/1300/900", description: "A double-page spread exploring how a single photograph can be cropped into two conflicting stories.", featured: true },
  { id: "a4", title: "Undertow", category: "Illustration", year: 2024, medium: "Digital illustration", imageUrl: "https://picsum.photos/seed/undertow-lanpus/1000/1250", description: "Part of a small series about pressure and depth, drawn entirely in a five-colour palette.", featured: true },
  { id: "a5", title: "Ledger", category: "Branding", year: 2024, medium: "Packaging", imageUrl: "https://picsum.photos/seed/ledger-lanpus/1100/1100", description: "Packaging study for a stationery brand — the die-line doubles as the decoration.", featured: false },
  { id: "a6", title: "Low Static", category: "Poster", year: 2023, medium: "Screen print", imageUrl: "https://picsum.photos/seed/lowstatic-lanpus/1000/1400", description: "Gig poster for a three-band bill, printed in two runs on newsprint stock.", featured: false },
];

const SEED_META = {
  name: "Lanpus",
  tagline: "Graphic design, mostly at night.",
  heroNote: "Selected work",
  editPasscode: "lanpus2025",
};

function loadFont() {
  if (document.getElementById("lanpus-portfolio-fonts")) return;
  const link = document.createElement("link");
  link.id = "lanpus-portfolio-fonts";
  link.rel = "stylesheet";
  link.href =
    "https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,400;0,9..144,500;0,9..144,600;1,9..144,500&family=Space+Grotesk:wght@400;500;700&family=IBM+Plex+Mono:wght@400;500&display=swap";
  document.head.appendChild(link);
}

function useBodyScrollLock(locked) {
  useEffect(() => {
    if (!locked) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, [locked]);
}

function useEscapeKey(onEscape) {
  useEffect(() => {
    if (!onEscape) return;
    const fn = (e) => { if (e.key === "Escape") onEscape(); };
    window.addEventListener("keydown", fn);
    return () => window.removeEventListener("keydown", fn);
  }, [onEscape]);
}

/** Traps Tab focus within the referenced element and restores focus to the
 * previously active element on unmount — keeps overlays keyboard-accessible. */
function useFocusTrap(active) {
  const ref = useRef(null);
  useEffect(() => {
    if (!active) return;
    const el = ref.current;
    const prevFocused = document.activeElement;
    const focusables = () =>
      el?.querySelectorAll('button, [href], input, textarea, select, [tabindex]:not([tabindex="-1"])') || [];
    const first = focusables()[0];
    first?.focus();
    const fn = (e) => {
      if (e.key !== "Tab") return;
      const items = Array.from(focusables());
      if (!items.length) return;
      const firstEl = items[0];
      const lastEl = items[items.length - 1];
      if (e.shiftKey && document.activeElement === firstEl) {
        e.preventDefault();
        lastEl.focus();
      } else if (!e.shiftKey && document.activeElement === lastEl) {
        e.preventDefault();
        firstEl.focus();
      }
    };
    el?.addEventListener("keydown", fn);
    return () => {
      el?.removeEventListener("keydown", fn);
      prevFocused?.focus?.();
    };
  }, [active]);
  return ref;
}

function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const fn = (e) => setReduced(e.matches);
    mq.addEventListener("change", fn);
    return () => mq.removeEventListener("change", fn);
  }, []);
  return reduced;
}

function Reveal({ children, delay = 0, className = "" }) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);
  const reduced = useReducedMotion();

  useEffect(() => {
    if (reduced) {
      setVisible(true);
      return;
    }
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          obs.disconnect();
        }
      },
      { threshold: 0.15 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [reduced]);

  return (
    <div
      ref={ref}
      className={`reveal ${visible ? "reveal-visible" : ""} ${className}`}
      style={{ transitionDelay: reduced ? "0ms" : `${delay}ms` }}
    >
      {children}
    </div>
  );
}

function CropCorners() {
  return (
    <>
      <span className="crop crop-tl" />
      <span className="crop crop-tr" />
      <span className="crop crop-bl" />
      <span className="crop crop-br" />
    </>
  );
}

function RegistrationMark({ size = 20 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className="reg-mark">
      <circle cx="12" cy="12" r="9.5" fill="none" stroke="currentColor" strokeWidth="1.1" />
      <line x1="12" y1="0.5" x2="12" y2="23.5" stroke="currentColor" strokeWidth="1.1" />
      <line x1="0.5" y1="12" x2="23.5" y2="12" stroke="currentColor" strokeWidth="1.1" />
    </svg>
  );
}

function swatchFor(category, map) {
  return map[category] || "#B9BDB0";
}

function ArtCard({ art, index, color, editMode, onOpen, onEdit, onDelete, onToggleFeatured, dark }) {
  const [imgOk, setImgOk] = useState(true);
  return (
    <div className={`art-card ${dark ? "art-card-dark" : ""}`}>
      <button
        className="art-card-media"
        onClick={() => onOpen(art)}
        aria-label={`Open ${art.title}`}
      >
        {imgOk ? (
          <img src={art.imageUrl} alt={art.title} onError={() => setImgOk(false)} loading="lazy" />
        ) : (
          <div className="art-card-fallback">
            <ImageOff size={22} strokeWidth={1.4} />
            <span>image unavailable</span>
          </div>
        )}
        <CropCorners />
        {editMode && (
          <span
            className="feature-toggle"
            role="button"
            tabIndex={0}
            aria-pressed={!!art.featured}
            onClick={(e) => {
              e.stopPropagation();
              onToggleFeatured(art);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                e.stopPropagation();
                onToggleFeatured(art);
              }
            }}
            title={art.featured ? "Remove from featured" : "Mark as featured"}
          >
            <Star size={14} fill={art.featured ? "#FF6A45" : "none"} color={art.featured ? "#FF6A45" : "#F3EEE2"} />
          </span>
        )}
      </button>
      <div className="art-card-meta">
        <div className="art-card-row">
          <span className="mono dim">{String(index + 1).padStart(2, "0")}</span>
          <span className="swatch-chip" style={{ background: color }} />
          <span className="mono dim">{art.category}</span>
        </div>
        <h3 onClick={() => onOpen(art)}>{art.title}</h3>
        <p className="mono dim small">{art.medium} · {art.year}</p>
      </div>
      {editMode && (
        <div className="art-card-actions">
          <button onClick={() => onEdit(art)} aria-label="Edit"><Pencil size={14} /></button>
          <button onClick={() => onDelete(art)} aria-label="Delete" className="danger"><Trash2 size={14} /></button>
        </div>
      )}
    </div>
  );
}

function ArtworkModal({ initial, categories, onClose, onSave }) {
  const isEdit = !!initial?.id;
  const [form, setForm] = useState(
    initial || { title: "", category: categories[0] || "Poster", year: new Date().getFullYear(), medium: "", imageUrl: "", description: "", featured: false }
  );
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));

  const canSave = form.title.trim() && form.imageUrl.trim();
  useEscapeKey(onClose);
  useBodyScrollLock(true);
  const trapRef = useFocusTrap(true);

  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={isEdit ? "Edit piece" : "Add piece"} ref={trapRef}>
        <div className="modal-head">
          <span className="mono dim">{isEdit ? "Edit piece" : "Add piece"}</span>
          <button onClick={onClose} aria-label="Close"><X size={18} /></button>
        </div>
        <div className="modal-body">
          <label>
            <span>Title</span>
            <input value={form.title} onChange={set("title")} placeholder="Meridian" />
          </label>
          <label>
            <span>Image URL</span>
            <input value={form.imageUrl} onChange={set("imageUrl")} placeholder="https://..." />
          </label>
          <div className="modal-grid">
            <label>
              <span>Category</span>
              <input value={form.category} onChange={set("category")} list="cat-list" placeholder="Poster" />
              <datalist id="cat-list">
                {categories.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </label>
            <label>
              <span>Year</span>
              <input value={form.year} onChange={set("year")} placeholder="2025" inputMode="numeric" />
            </label>
          </div>
          <label>
            <span>Medium</span>
            <input value={form.medium} onChange={set("medium")} placeholder="Risograph print" />
          </label>
          <label>
            <span>Description</span>
            <textarea value={form.description} onChange={set("description")} rows={3} placeholder="A short note about the piece." />
          </label>
          <label className="row">
            <input type="checkbox" checked={!!form.featured} onChange={set("featured")} />
            <span>Show on home page</span>
          </label>
        </div>
        <div className="modal-foot">
          <button className="ghost" onClick={onClose}>Cancel</button>
          <button className="primary" disabled={!canSave} onClick={() => onSave(form)}>
            <Check size={14} /> {isEdit ? "Save changes" : "Add to portfolio"}
          </button>
        </div>
      </div>
    </div>
  );
}

function Lightbox({ art, color, onClose, onNav, position }) {
  useEscapeKey(onClose);
  useBodyScrollLock(true);
  const trapRef = useFocusTrap(true);

  useEffect(() => {
    const fn = (e) => {
      if (e.key === "ArrowRight") onNav(1);
      if (e.key === "ArrowLeft") onNav(-1);
    };
    window.addEventListener("keydown", fn);
    return () => window.removeEventListener("keydown", fn);
  }, [onNav]);

  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="lightbox" role="dialog" aria-modal="true" aria-label={art.title} ref={trapRef}>
        <button className="lightbox-close" onClick={onClose} aria-label="Close"><X size={20} /></button>
        <div className="lightbox-media">
          <img src={art.imageUrl} alt={art.title} />
          <CropCorners />
          {position && (
            <>
              <button className="lightbox-nav lightbox-nav-prev" onClick={() => onNav(-1)} aria-label="Previous piece">
                <ChevronLeft size={20} />
              </button>
              <button className="lightbox-nav lightbox-nav-next" onClick={() => onNav(1)} aria-label="Next piece">
                <ChevronRight size={20} />
              </button>
            </>
          )}
        </div>
        <div className="lightbox-info">
          <span className="mono dim row">
            <span className="swatch-chip" style={{ background: color }} /> {art.category} · {art.medium} · {art.year}
            {position && <span className="lightbox-pos">{position}</span>}
          </span>
          <h2>{art.title}</h2>
          {art.description && <p>{art.description}</p>}
        </div>
      </div>
    </div>
  );
}

function ConfirmDelete({ art, onCancel, onConfirm }) {
  useEscapeKey(onCancel);
  useBodyScrollLock(true);
  const trapRef = useFocusTrap(true);
  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onCancel()}>
      <div className="modal small-modal" role="dialog" aria-modal="true" aria-label="Confirm delete" ref={trapRef}>
        <div className="modal-body">
          <p>Remove <strong>{art.title}</strong> from the portfolio? This can't be undone.</p>
        </div>
        <div className="modal-foot">
          <button className="ghost" onClick={onCancel}>Cancel</button>
          <button className="danger-solid" onClick={onConfirm}><Trash2 size={14} /> Delete</button>
        </div>
      </div>
    </div>
  );
}

function EditLock({ passcode, onCancel, onUnlock }) {
  const [value, setValue] = useState("");
  const [error, setError] = useState(false);
  useEscapeKey(onCancel);
  useBodyScrollLock(true);
  const trapRef = useFocusTrap(true);

  function submit(e) {
    e.preventDefault();
    if (value === passcode) {
      onUnlock();
    } else {
      setError(true);
    }
  }

  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onCancel()}>
      <div className="modal small-modal" role="dialog" aria-modal="true" aria-label="Unlock edit mode" ref={trapRef}>
        <div className="modal-head">
          <span className="mono dim"><Lock size={12} style={{ marginRight: 6, verticalAlign: -1 }} />Editor access</span>
          <button onClick={onCancel} aria-label="Close"><X size={18} /></button>
        </div>
        <form onSubmit={submit}>
          <div className="modal-body">
            <p>Enter the editor passcode to add, edit, or remove pieces.</p>
            <label>
              <span>Passcode</span>
              <input
                type="password"
                autoFocus
                value={value}
                onChange={(e) => { setValue(e.target.value); setError(false); }}
                placeholder="••••••••"
              />
            </label>
            {error && <p className="field-error mono">That passcode isn't right — try again.</p>}
          </div>
          <div className="modal-foot">
            <button type="button" className="ghost" onClick={onCancel}>Cancel</button>
            <button type="submit" className="primary" disabled={!value}><Lock size={14} /> Unlock</button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function App() {
  useEffect(() => { loadFont(); }, []);

  const [loading, setLoading] = useState(true);
  const [meta, setMeta] = useState(SEED_META);
  const [artworks, setArtworks] = useState([]);
  const [page, setPage] = useState("home");
  const [editMode, setEditMode] = useState(false);
  const [editLockOpen, setEditLockOpen] = useState(false);
  const [sort, setSort] = useState("newest");
  const [navOpen, setNavOpen] = useState(false);
  const [modal, setModal] = useState(null); // { mode: 'add'|'edit', art }
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [lightboxArt, setLightboxArt] = useState(null);
  const [filter, setFilter] = useState("All");
  const [editingHero, setEditingHero] = useState(false);
  const [heroDraft, setHeroDraft] = useState(SEED_META);
  const [saveErr, setSaveErr] = useState(false);

  const persist = useCallback(async (nextMeta, nextArtworks) => {
    try {
      const res = await window.storage.set(STORAGE_KEY, JSON.stringify({ meta: nextMeta, artworks: nextArtworks }), false);
      if (!res) setSaveErr(true);
      else setSaveErr(false);
    } catch {
      setSaveErr(true);
    }
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const res = await window.storage.get(STORAGE_KEY, false);
        if (res?.value) {
          const parsed = JSON.parse(res.value);
          setMeta(parsed.meta || SEED_META);
          setArtworks(parsed.artworks || []);
        } else {
          setMeta(SEED_META);
          setArtworks(SEED_ARTWORKS);
          await persist(SEED_META, SEED_ARTWORKS);
        }
      } catch {
        setMeta(SEED_META);
        setArtworks(SEED_ARTWORKS);
      } finally {
        setLoading(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const categories = useMemo(() => {
    const seen = [];
    artworks.forEach((a) => { if (a.category && !seen.includes(a.category)) seen.push(a.category); });
    return seen;
  }, [artworks]);

  const colorMap = useMemo(() => {
    const m = {};
    categories.forEach((c, i) => { m[c] = SWATCHES[i % SWATCHES.length]; });
    return m;
  }, [categories]);

  const featured = useMemo(() => artworks.filter((a) => a.featured), [artworks]);
  const heroArt = featured[0];
  const restFeatured = featured.slice(1);

  useEffect(() => {
    if (filter !== "All" && !categories.includes(filter)) setFilter("All");
  }, [categories, filter]);

  const filteredExplore = useMemo(() => {
    const base = filter === "All" ? artworks : artworks.filter((a) => a.category === filter);
    const sorted = [...base];
    if (sort === "newest") sorted.sort((a, b) => (Number(b.year) || 0) - (Number(a.year) || 0));
    else if (sort === "oldest") sorted.sort((a, b) => (Number(a.year) || 0) - (Number(b.year) || 0));
    else if (sort === "az") sorted.sort((a, b) => a.title.localeCompare(b.title));
    return sorted;
  }, [artworks, filter, sort]);

  const lightboxList = page === "home" ? featured : filteredExplore;

  function updateArtworks(next) {
    setArtworks(next);
    persist(meta, next);
  }

  function handleSaveArt(form) {
    const isEdit = !!form.id;
    let next;
    if (isEdit) {
      next = artworks.map((a) => (a.id === form.id ? { ...form, year: Number(form.year) || form.year } : a));
    } else {
      const id = "a" + Date.now();
      next = [...artworks, { ...form, id, year: Number(form.year) || form.year }];
    }
    updateArtworks(next);
    setModal(null);
  }

  function handleDelete() {
    updateArtworks(artworks.filter((a) => a.id !== deleteTarget.id));
    setDeleteTarget(null);
  }

  function toggleFeatured(art) {
    updateArtworks(artworks.map((a) => (a.id === art.id ? { ...a, featured: !a.featured } : a)));
  }

  function saveHero() {
    setMeta(heroDraft);
    persist(heroDraft, artworks);
    setEditingHero(false);
  }

  function goto(p) {
    setPage(p);
    setNavOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  if (loading) {
    return (
      <div className="wall-bg loading-screen">
        <style>{BASE_CSS}</style>
        <RegistrationMark size={28} />
        <span className="mono dim" style={{ marginTop: 10 }}>loading portfolio…</span>
      </div>
    );
  }

  return (
    <div className="site">
      <style>{BASE_CSS}</style>

      <header className="nav">
        <button className="brand" onClick={() => goto("home")}>
          <RegistrationMark size={18} />
          <span>{meta.name}</span>
        </button>
        <nav className={`nav-links ${navOpen ? "nav-links-open" : ""}`}>
          <button className={page === "home" ? "active" : ""} onClick={() => goto("home")}>Home</button>
          <button className={page === "explore" ? "active" : ""} onClick={() => goto("explore")}>Explore</button>
          <label className="edit-toggle">
            <input
              type="checkbox"
              checked={editMode}
              onChange={(e) => (e.target.checked ? setEditLockOpen(true) : setEditMode(false))}
            />
            <span className="toggle-track"><span className="toggle-thumb" /></span>
            <span className="mono">{editMode ? "Editing" : "Edit mode"}</span>
          </label>
        </nav>
        <button className="nav-burger" onClick={() => setNavOpen((v) => !v)} aria-label="Menu">
          <Menu size={20} />
        </button>
      </header>

      {saveErr && <div className="save-banner mono">Couldn't save changes — they'll be lost on refresh.</div>}

      {page === "home" ? (
        <main>
          <section className="hero">
            <div className="hero-top mono dim">
              <span>{meta.heroNote || "Selected work"}</span>
              <span>{String(featured.length).padStart(2, "0")} / {String(artworks.length).padStart(2, "0")}</span>
            </div>

            <div className="hero-heading">
              {editingHero ? (
                <div className="hero-edit">
                  <input value={heroDraft.name} onChange={(e) => setHeroDraft((h) => ({ ...h, name: e.target.value }))} placeholder="Your name" />
                  <input value={heroDraft.tagline} onChange={(e) => setHeroDraft((h) => ({ ...h, tagline: e.target.value }))} placeholder="Tagline" />
                  <div className="row" style={{ gap: 8 }}>
                    <button className="primary" onClick={saveHero}><Check size={14} /> Save</button>
                    <button className="ghost" onClick={() => { setEditingHero(false); setHeroDraft(meta); }}>Cancel</button>
                  </div>
                </div>
              ) : (
                <>
                  <h1>{meta.name}<span className="accent-dot">.</span></h1>
                  <p className="tagline">{meta.tagline}</p>
                  {editMode && (
                    <button className="inline-edit" onClick={() => { setHeroDraft(meta); setEditingHero(true); }}>
                      <Pencil size={12} /> edit intro
                    </button>
                  )}
                </>
              )}
            </div>

            {heroArt ? (
              <Reveal className="hero-piece">
                <button className="hero-media" onClick={() => setLightboxArt(heroArt)}>
                  <img src={heroArt.imageUrl} alt={heroArt.title} />
                  <CropCorners />
                </button>
                <div className="hero-piece-meta">
                  <h2>{heroArt.title}</h2>
                  <p className="mono dim">
                    <span className="swatch-chip" style={{ background: swatchFor(heroArt.category, colorMap) }} />
                    {" "}{heroArt.category} · {heroArt.medium} · {heroArt.year}
                  </p>
                </div>
              </Reveal>
            ) : (
              <div className="empty-hero">
                <p>Nothing featured yet.</p>
                {editMode && <button className="primary" onClick={() => setModal({ art: null })}><Plus size={14} /> Add your first piece</button>}
              </div>
            )}
          </section>

          {restFeatured.length > 0 && (
            <section className="wall-section">
              <div className="section-head">
                <h3 className="mono dim">The wall</h3>
                <button className="link-btn" onClick={() => goto("explore")}>See everything <ArrowRight size={14} /></button>
              </div>
              <div className="gallery-grid">
                {restFeatured.map((art, i) => (
                  <Reveal key={art.id} delay={i * 90}>
                    <ArtCard
                      art={art}
                      index={artworks.findIndex((a) => a.id === art.id)}
                      color={swatchFor(art.category, colorMap)}
                      editMode={editMode}
                      onOpen={setLightboxArt}
                      onEdit={(a) => setModal({ art: a })}
                      onDelete={setDeleteTarget}
                      onToggleFeatured={toggleFeatured}
                      dark
                    />
                  </Reveal>
                ))}
              </div>
            </section>
          )}

          <footer className="site-footer">
            <RegistrationMark size={16} />
            <p className="mono dim">{meta.name} — built with crop marks and too much coffee.</p>
          </footer>
        </main>
      ) : (
        <main className="explore">
          <div className="explore-head">
            <div>
              <h1 className="mono">Everything</h1>
              <p className="mono dim">{filteredExplore.length} piece{filteredExplore.length !== 1 ? "s" : ""}</p>
            </div>
            {editMode && (
              <button className="primary" onClick={() => setModal({ art: null })}>
                <Plus size={14} /> Add piece
              </button>
            )}
          </div>

          <div className="filter-row">
            <div className="chip-group">
              <button className={filter === "All" ? "chip active" : "chip"} onClick={() => setFilter("All")}>All</button>
              {categories.map((c) => (
                <button key={c} className={filter === c ? "chip active" : "chip"} onClick={() => setFilter(c)}>
                  <span className="swatch-chip" style={{ background: colorMap[c] }} /> {c}
                </button>
              ))}
            </div>
            <label className="sort-select mono dim">
              <ArrowUpDown size={12} />
              <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort pieces">
                <option value="newest">Newest first</option>
                <option value="oldest">Oldest first</option>
                <option value="az">A – Z</option>
              </select>
            </label>
          </div>

          {filteredExplore.length === 0 ? (
            <div className="empty-hero">
              <p>{artworks.length === 0 ? "Nothing here yet." : "Nothing in this category."}</p>
              {editMode && artworks.length === 0 && (
                <button className="primary" onClick={() => setModal({ art: null })}><Plus size={14} /> Add your first piece</button>
              )}
            </div>
          ) : (
            <div className="gallery-grid explore-grid">
              {filteredExplore.map((art, i) => (
                <Reveal key={art.id} delay={Math.min(i, 8) * 60}>
                  <ArtCard
                    art={art}
                    index={artworks.findIndex((a) => a.id === art.id)}
                    color={swatchFor(art.category, colorMap)}
                    editMode={editMode}
                    onOpen={setLightboxArt}
                    onEdit={(a) => setModal({ art: a })}
                    onDelete={setDeleteTarget}
                    onToggleFeatured={toggleFeatured}
                  />
                </Reveal>
              ))}
            </div>
          )}
        </main>
      )}

      {modal !== null && (
        <ArtworkModal
          initial={modal.art}
          categories={categories}
          onClose={() => setModal(null)}
          onSave={handleSaveArt}
        />
      )}
      {deleteTarget && (
        <ConfirmDelete art={deleteTarget} onCancel={() => setDeleteTarget(null)} onConfirm={handleDelete} />
      )}
      {lightboxArt && (
        <Lightbox
          art={lightboxArt}
          color={swatchFor(lightboxArt.category, colorMap)}
          onClose={() => setLightboxArt(null)}
          position={
            lightboxList.length > 1
              ? `${String(lightboxList.findIndex((a) => a.id === lightboxArt.id) + 1).padStart(2, "0")} / ${String(lightboxList.length).padStart(2, "0")}`
              : null
          }
          onNav={(dir) => {
            const i = lightboxList.findIndex((a) => a.id === lightboxArt.id);
            if (i === -1 || lightboxList.length < 2) return;
            const next = (i + dir + lightboxList.length) % lightboxList.length;
            setLightboxArt(lightboxList[next]);
          }}
        />
      )}
      {editLockOpen && (
        <EditLock
          passcode={meta.editPasscode}
          onCancel={() => setEditLockOpen(false)}
          onUnlock={() => { setEditMode(true); setEditLockOpen(false); }}
        />
      )}
    </div>
  );
}

const BASE_CSS = `
:root {
  --wall: #12151A;
  --wall-2: #191D24;
  --matte: #F3EEE2;
  --matte-2: #E9E2D2;
  --ink: #FF6A45;
  --soft: #B9BDB0;
  --line: rgba(243,238,226,0.14);
}
* { box-sizing: border-box; }
.site { background: var(--wall); color: var(--matte); min-height: 100vh; font-family: 'Space Grotesk', sans-serif; }
.wall-bg { background: var(--wall); color: var(--soft); }
.loading-screen { min-height: 100vh; display: flex; flex-direction: column; align-items: center; justify-content: center; }
.mono { font-family: 'IBM Plex Mono', monospace; letter-spacing: 0.02em; }
.dim { color: var(--soft); }
.small { font-size: 0.78rem; }
h1, h2, h3 { font-family: 'Fraunces', serif; font-weight: 500; margin: 0; }
.accent-dot { color: var(--ink); }

.nav { position: sticky; top: 0; z-index: 20; display: flex; align-items: center; justify-content: space-between; padding: 18px 28px; background: rgba(18,21,26,0.86); backdrop-filter: blur(8px); border-bottom: 1px solid var(--line); }
.brand { display: flex; align-items: center; gap: 8px; background: none; border: none; color: var(--matte); font-family: 'Space Grotesk', sans-serif; font-weight: 700; font-size: 1.05rem; letter-spacing: 0.02em; cursor: pointer; }
.nav-links { display: flex; align-items: center; gap: 22px; }
.nav-links button { background: none; border: none; color: var(--soft); font-family: 'Space Grotesk', sans-serif; font-size: 0.92rem; cursor: pointer; padding: 4px 2px; border-bottom: 1px solid transparent; }
.nav-links button.active, .nav-links button:hover { color: var(--matte); border-bottom-color: var(--ink); }
.nav-burger { display: none; background: none; border: none; color: var(--matte); }
.edit-toggle { display: flex; align-items: center; gap: 8px; cursor: pointer; }
.edit-toggle input { display: none; }
.toggle-track { width: 34px; height: 18px; background: rgba(243,238,226,0.18); border-radius: 20px; position: relative; transition: background 0.2s; }
.toggle-thumb { position: absolute; top: 2px; left: 2px; width: 14px; height: 14px; background: var(--soft); border-radius: 50%; transition: transform 0.2s, background 0.2s; }
.edit-toggle input:checked + .toggle-track { background: rgba(255,106,69,0.35); }
.edit-toggle input:checked + .toggle-track .toggle-thumb { transform: translateX(16px); background: var(--ink); }
.edit-toggle span.mono { font-size: 0.72rem; color: var(--soft); }

.save-banner { background: #4a2a20; color: #ffd9c9; text-align: center; padding: 6px; font-size: 0.75rem; }

.hero { padding: 56px 28px 24px; max-width: 1100px; margin: 0 auto; }
.hero-top { display: flex; justify-content: space-between; font-size: 0.76rem; margin-bottom: 18px; }
.hero-heading h1 { font-size: clamp(2.6rem, 8vw, 5rem); line-height: 0.98; }
.tagline { color: var(--soft); font-size: 1.05rem; margin-top: 10px; max-width: 40ch; }
.inline-edit { margin-top: 10px; background: none; border: 1px dashed var(--line); color: var(--soft); font-size: 0.72rem; font-family: 'IBM Plex Mono', monospace; padding: 4px 9px; border-radius: 20px; cursor: pointer; display: inline-flex; gap: 6px; align-items: center; }
.hero-edit { display: flex; flex-direction: column; gap: 10px; max-width: 480px; }
.hero-edit input { background: var(--wall-2); border: 1px solid var(--line); color: var(--matte); padding: 10px 12px; font-family: 'Fraunces', serif; font-size: 1.1rem; border-radius: 4px; }

.hero-piece { margin-top: 42px; }
.hero-media { position: relative; display: block; width: 100%; border: none; padding: 0; cursor: pointer; background: var(--matte-2); border-radius: 2px; overflow: hidden; }
.hero-media img { width: 100%; max-height: 620px; object-fit: cover; display: block; transition: transform 0.6s ease; }
.hero-media:hover img { transform: scale(1.015); }
.hero-piece-meta { display: flex; justify-content: space-between; align-items: baseline; margin-top: 16px; flex-wrap: wrap; gap: 6px; }
.hero-piece-meta h2 { font-size: 1.6rem; }
.hero-piece-meta .row { display: flex; align-items: center; }

.empty-hero { text-align: center; padding: 60px 20px; color: var(--soft); }
.empty-hero p { margin-bottom: 14px; }

.wall-section { max-width: 1100px; margin: 70px auto 0; padding: 0 28px; }
.section-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; }
.section-head h3 { font-size: 0.8rem; text-transform: uppercase; letter-spacing: 0.08em; }
.link-btn { background: none; border: none; color: var(--matte); display: inline-flex; align-items: center; gap: 6px; font-family: 'Space Grotesk', sans-serif; cursor: pointer; font-size: 0.88rem; }
.link-btn:hover { color: var(--ink); }

.gallery-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 26px; padding-bottom: 60px; }

.reveal { opacity: 0; transform: translateY(26px); transition: opacity 0.6s ease, transform 0.6s ease; }
.reveal-visible { opacity: 1; transform: translateY(0); }

.art-card { position: relative; display: flex; flex-direction: column; }
.art-card-media { position: relative; border: none; padding: 0; background: var(--matte-2); cursor: pointer; overflow: hidden; border-radius: 2px; aspect-ratio: 4 / 5; }
.art-card-media img { width: 100%; height: 100%; object-fit: cover; display: block; transition: transform 0.5s ease; }
.art-card:hover .art-card-media img { transform: scale(1.05); }
.art-card-fallback { width: 100%; height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px; color: #8a8577; font-size: 0.72rem; font-family: 'IBM Plex Mono', monospace; }

.crop { position: absolute; width: 14px; height: 14px; opacity: 0; transition: opacity 0.3s ease; pointer-events: none; }
.art-card:hover .crop, .hero-media:hover .crop, .lightbox-media .crop { opacity: 0.85; }
.crop-tl { top: 8px; left: 8px; border-top: 1.5px solid var(--ink); border-left: 1.5px solid var(--ink); }
.crop-tr { top: 8px; right: 8px; border-top: 1.5px solid var(--ink); border-right: 1.5px solid var(--ink); }
.crop-bl { bottom: 8px; left: 8px; border-bottom: 1.5px solid var(--ink); border-left: 1.5px solid var(--ink); }
.crop-br { bottom: 8px; right: 8px; border-bottom: 1.5px solid var(--ink); border-right: 1.5px solid var(--ink); }

.feature-toggle { position: absolute; top: 10px; right: 10px; width: 28px; height: 28px; border-radius: 50%; background: rgba(18,21,26,0.55); display: flex; align-items: center; justify-content: center; cursor: pointer; }

.art-card-meta { padding-top: 12px; }
.art-card-row { display: flex; align-items: center; gap: 8px; font-size: 0.72rem; margin-bottom: 4px; }
.swatch-chip { width: 9px; height: 9px; border-radius: 50%; display: inline-block; }
.art-card h3 { font-size: 1.15rem; cursor: pointer; }
.art-card-actions { display: flex; gap: 8px; margin-top: 8px; }
.art-card-actions button { flex: 1; background: var(--wall-2); border: 1px solid var(--line); color: var(--soft); padding: 6px; border-radius: 4px; cursor: pointer; display: flex; align-items: center; justify-content: center; }
.art-card-actions button:hover { color: var(--matte); border-color: var(--soft); }
.art-card-actions button.danger:hover { color: #ff8a6a; border-color: #ff8a6a; }

.site-footer { display: flex; flex-direction: column; align-items: center; gap: 10px; padding: 50px 20px 70px; color: var(--soft); }

.explore { max-width: 1200px; margin: 0 auto; padding: 40px 28px 60px; }
.explore-head { display: flex; justify-content: space-between; align-items: flex-end; margin-bottom: 22px; flex-wrap: wrap; gap: 14px; }
.explore-head h1 { font-size: 1.1rem; text-transform: uppercase; letter-spacing: 0.08em; font-family: 'IBM Plex Mono', monospace; font-weight: 500; }
.filter-row { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 14px; margin-bottom: 34px; }
.chip-group { display: flex; flex-wrap: wrap; gap: 8px; }
.sort-select { display: inline-flex; align-items: center; gap: 7px; font-size: 0.76rem; }
.sort-select select { background: var(--wall-2); border: 1px solid var(--line); color: var(--soft); padding: 6px 10px; border-radius: 20px; font-family: 'IBM Plex Mono', monospace; font-size: 0.76rem; cursor: pointer; }
.sort-select select:hover { color: var(--matte); }
.chip { display: inline-flex; align-items: center; gap: 6px; background: var(--wall-2); border: 1px solid var(--line); color: var(--soft); padding: 6px 13px; border-radius: 20px; font-size: 0.78rem; cursor: pointer; font-family: 'IBM Plex Mono', monospace; }
.chip.active { color: var(--matte); border-color: var(--matte); }
.explore-grid { grid-template-columns: repeat(auto-fill, minmax(230px, 1fr)); }

button.primary { background: var(--ink); color: #1a0e08; border: none; padding: 10px 16px; border-radius: 4px; display: inline-flex; align-items: center; gap: 7px; font-family: 'Space Grotesk', sans-serif; font-weight: 700; font-size: 0.85rem; cursor: pointer; }
button.primary:disabled { opacity: 0.4; cursor: not-allowed; }
button.ghost { background: none; border: 1px solid var(--line); color: var(--soft); padding: 10px 16px; border-radius: 4px; cursor: pointer; font-family: 'Space Grotesk', sans-serif; font-size: 0.85rem; }
button.danger-solid { background: #c94a30; color: #fff2ec; border: none; padding: 10px 16px; border-radius: 4px; display: inline-flex; gap: 7px; align-items: center; cursor: pointer; font-family: 'Space Grotesk', sans-serif; font-size: 0.85rem; }

.overlay { position: fixed; inset: 0; background: rgba(10,11,13,0.72); backdrop-filter: blur(3px); display: flex; align-items: center; justify-content: center; z-index: 50; padding: 20px; }
.modal { background: var(--wall-2); border: 1px solid var(--line); border-radius: 6px; width: 100%; max-width: 480px; max-height: 88vh; overflow-y: auto; }
.small-modal { max-width: 380px; }
.modal-head { display: flex; justify-content: space-between; align-items: center; padding: 16px 20px; border-bottom: 1px solid var(--line); }
.modal-head button { background: none; border: none; color: var(--soft); cursor: pointer; }
.modal-body { padding: 18px 20px; display: flex; flex-direction: column; gap: 14px; color: var(--matte); }
.modal-body p { color: var(--soft); line-height: 1.5; }
.modal-body label { display: flex; flex-direction: column; gap: 6px; font-size: 0.8rem; color: var(--soft); }
.modal-body label.row { flex-direction: row; align-items: center; gap: 8px; }
.modal-body input[type=text], .modal-body input:not([type=checkbox]), .modal-body textarea { background: var(--wall); border: 1px solid var(--line); color: var(--matte); padding: 9px 11px; border-radius: 4px; font-family: 'Space Grotesk', sans-serif; font-size: 0.9rem; }
.modal-body textarea { resize: vertical; }
.modal-grid { display: grid; grid-template-columns: 2fr 1fr; gap: 12px; }
.modal-foot { display: flex; justify-content: flex-end; gap: 10px; padding: 16px 20px; border-top: 1px solid var(--line); }

.lightbox { max-width: 780px; width: 100%; max-height: 90vh; overflow-y: auto; position: relative; }
.lightbox-close { position: absolute; top: -6px; right: -6px; background: var(--wall-2); border: 1px solid var(--line); color: var(--matte); width: 34px; height: 34px; border-radius: 50%; cursor: pointer; z-index: 2; }
.lightbox-media { position: relative; background: var(--matte-2); border-radius: 2px; overflow: hidden; }
.lightbox-media img { width: 100%; max-height: 62vh; object-fit: contain; background: var(--matte-2); display: block; }
.lightbox-info { background: var(--wall-2); padding: 20px 22px 24px; border-radius: 0 0 4px 4px; }
.lightbox-info h2 { font-size: 1.6rem; margin: 8px 0 10px; }
.lightbox-info p { color: var(--soft); line-height: 1.6; font-size: 0.92rem; }
.lightbox-info .row { display: flex; align-items: center; gap: 6px; }
.lightbox-pos { margin-left: auto; }

.lightbox-nav { position: absolute; top: 50%; transform: translateY(-50%); background: rgba(18,21,26,0.65); border: 1px solid var(--line); color: var(--matte); width: 38px; height: 38px; border-radius: 50%; cursor: pointer; z-index: 2; display: flex; align-items: center; justify-content: center; }
.lightbox-nav:hover { border-color: var(--matte); color: var(--ink); }
.lightbox-nav-prev { left: 12px; }
.lightbox-nav-next { right: 12px; }

.field-error { color: #ff8a6a; font-size: 0.76rem; margin-top: -6px; }

.reg-mark { color: var(--ink); }

:focus-visible { outline: 2px solid var(--ink); outline-offset: 2px; }
.toggle-track:has(+ :focus-visible), .edit-toggle input:focus-visible + .toggle-track { outline: 2px solid var(--ink); outline-offset: 2px; }

@media (max-width: 720px) {
  .nav-burger { display: block; }
  .nav-links { position: fixed; top: 60px; right: 0; left: 0; background: var(--wall); border-bottom: 1px solid var(--line); flex-direction: column; align-items: flex-start; gap: 16px; padding: 18px 24px; transform: translateY(-8px); opacity: 0; pointer-events: none; transition: all 0.2s ease; }
  .nav-links-open { transform: translateY(0); opacity: 1; pointer-events: auto; }
  .hero { padding-top: 34px; }
  .modal-grid { grid-template-columns: 1fr; }
}

@media (prefers-reduced-motion: reduce) {
  .reveal { transition: none; }
  .hero-media img, .art-card-media img { transition: none; }
}
`;
