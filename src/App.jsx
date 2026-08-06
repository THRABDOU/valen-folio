import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import {
  Plus, Pencil, Trash2, X, Star, ArrowRight, Menu,
  Check, ImageOff, ChevronLeft, ChevronRight, Lock, ArrowUpDown,
} from "lucide-react";

/* ═══════════════════════════════════════════════════════════════
   TOKENS & SEED DATA
   ═══════════════════════════════════════════════════════════════ */
const SWATCHES = ["#FF6A45", "#E3A73E", "#3FA79A", "#8D7CD8", "#E48FB0", "#6FA8D8"];

const SEED_ARTWORKS = [
  { id: "a1", title: "Meridian", category: "Poster", year: 2025, medium: "Risograph print", imageUrl: "https://picsum.photos/seed/meridian-lanpus/1000/1300", description: "A two-colour riso poster built around a single typographic gesture — the letterforms bend along a horizon line that never quite resolves.", featured: true },
  { id: "a2", title: "Northbound", category: "Branding", year: 2025, medium: "Identity system", imageUrl: "https://picsum.photos/seed/northbound-lanpus/1200/1200", description: "Wordmark, grid and colour system for a fictional outdoor outfitter — built to survive everything from a tote bag to a trailhead sign.", featured: true },
  { id: "a3", title: "Split Frame", category: "Editorial", year: 2024, medium: "Magazine spread", imageUrl: "https://picsum.photos/seed/splitframe-lanpus/1300/900", description: "A double-page spread exploring how a single photograph can be cropped into two conflicting stories.", featured: true },
  { id: "a4", title: "Undertow", category: "Illustration", year: 2024, medium: "Digital illustration", imageUrl: "https://picsum.photos/seed/undertow-lanpus/1000/1250", description: "Part of a small series about pressure and depth, drawn entirely in a five-colour palette.", featured: true },
  { id: "a5", title: "Ledger", category: "Branding", year: 2024, medium: "Packaging", imageUrl: "https://picsum.photos/seed/ledger-lanpus/1100/1100", description: "Packaging study for a stationery brand — the die-line doubles as the decoration.", featured: false },
  { id: "a6", title: "Low Static", category: "Poster", year: 2023, medium: "Screen print", imageUrl: "https://picsum.photos/seed/lowstatic-lanpus/1000/1400", description: "Gig poster for a three-band bill, printed in two runs on newsprint stock.", featured: false },
];

const SEED_META = {
  name: "Valen",
  tagline: "Graphic design, forged in late-night ink.",
  heroNote: "Selected work",
  editPasscode: "valen2025",
};

/* ═══════════════════════════════════════════════════════════════
   HOOKS
   ═══════════════════════════════════════════════════════════════ */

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
      if (e.shiftKey && document.activeElement === firstEl) { e.preventDefault(); lastEl.focus(); }
      else if (!e.shiftKey && document.activeElement === lastEl) { e.preventDefault(); firstEl.focus(); }
    };
    el?.addEventListener("keydown", fn);
    return () => { el?.removeEventListener("keydown", fn); prevFocused?.focus?.(); };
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

function useScrollProgress() {
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    const fn = () => {
      const h = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(h > 0 ? window.scrollY / h : 0);
    };
    window.addEventListener("scroll", fn, { passive: true });
    return () => window.removeEventListener("scroll", fn);
  }, []);
  return progress;
}

function useNavScrolled() {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const fn = () => setScrolled(window.scrollY > 40);
    window.addEventListener("scroll", fn, { passive: true });
    return () => window.removeEventListener("scroll", fn);
  }, []);
  return scrolled;
}

/* ═══════════════════════════════════════════════════════════════
   ANIMATION COMPONENTS
   ═══════════════════════════════════════════════════════════════ */

function ScrollProgress({ progress }) {
  return (
    <div
      className="scroll-progress"
      style={{ transform: `scaleX(${progress})` }}
    />
  );
}

function GrainOverlay() {
  return (
    <svg className="grain-overlay" width="100%" height="100%">
      <filter id="grain-filter">
        <feTurbulence type="fractalNoise" baseFrequency="0.65" numOctaves="3" stitchTiles="stitch" />
        <feColorMatrix type="saturate" values="0" />
      </filter>
      <rect width="100%" height="100%" filter="url(#grain-filter)" />
    </svg>
  );
}

function Vignette() {
  return <div className="vignette" />;
}

function TextSplitReveal({ text, delay = 0 }) {
  const reduced = useReducedMotion();
  if (reduced) return <>{text}</>;

  const chars = text.split("");
  return chars.map((char, i) => (
    <span
      key={i}
      className="char-reveal"
      style={{
        animationDelay: `${delay + i * 45}ms`,
        display: char === " " ? "inline" : undefined,
      }}
    >
      {char === " " ? "\u00A0" : char}
    </span>
  ));
}

function RegistrationMark({ size = 20, className = "" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className={`reg-mark ${className}`}>
      <circle cx="12" cy="12" r="9.5" fill="none" stroke="currentColor" strokeWidth="1" />
      <line x1="12" y1="0.5" x2="12" y2="23.5" stroke="currentColor" strokeWidth="1" />
      <line x1="0.5" y1="12" x2="23.5" y2="12" stroke="currentColor" strokeWidth="1" />
    </svg>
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

function Reveal({ children, delay = 0, className = "" }) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);
  const reduced = useReducedMotion();

  useEffect(() => {
    if (reduced) { setVisible(true); return; }
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) { setVisible(true); obs.disconnect(); }
      },
      { threshold: 0.1 }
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

/* ═══════════════════════════════════════════════════════════════
   ART CARD — with 3D tilt + cursor-following shine
   ═══════════════════════════════════════════════════════════════ */

function ArtCard({ art, index, color, editMode, onOpen, onEdit, onDelete, onToggleFeatured, dark }) {
  const [imgOk, setImgOk] = useState(true);
  const cardRef = useRef(null);
  const mediaRef = useRef(null);

  const handleMouseMove = useCallback((e) => {
    const el = mediaRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    const rotateX = ((y - 50) / 50) * -6;
    const rotateY = ((x - 50) / 50) * 6;
    el.style.transform = `perspective(800px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale(1.02)`;
    el.style.setProperty("--mouse-x", `${x}%`);
    el.style.setProperty("--mouse-y", `${y}%`);
  }, []);

  const handleMouseLeave = useCallback(() => {
    const el = mediaRef.current;
    if (!el) return;
    el.style.transform = "";
    el.style.removeProperty("--mouse-x");
    el.style.removeProperty("--mouse-y");
  }, []);

  return (
    <div className={`art-card ${dark ? "art-card-dark" : ""}`} ref={cardRef} style={{ "--card-glow": color + "30" }}>
      <button
        className="art-card-media"
        ref={mediaRef}
        onClick={() => onOpen(art)}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        aria-label={`Open ${art.title}`}
      >
        <div className="card-shine" />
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
            onClick={(e) => { e.stopPropagation(); onToggleFeatured(art); }}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault(); e.stopPropagation(); onToggleFeatured(art);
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

/* ═══════════════════════════════════════════════════════════════
   MODALS
   ═══════════════════════════════════════════════════════════════ */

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
          <label><span>Title</span><input value={form.title} onChange={set("title")} placeholder="Meridian" /></label>
          <label><span>Image URL</span><input value={form.imageUrl} onChange={set("imageUrl")} placeholder="https://..." /></label>
          <div className="modal-grid">
            <label>
              <span>Category</span>
              <input value={form.category} onChange={set("category")} list="cat-list" placeholder="Poster" />
              <datalist id="cat-list">{categories.map((c) => <option key={c} value={c} />)}</datalist>
            </label>
            <label><span>Year</span><input value={form.year} onChange={set("year")} placeholder="2025" inputMode="numeric" /></label>
          </div>
          <label><span>Medium</span><input value={form.medium} onChange={set("medium")} placeholder="Risograph print" /></label>
          <label><span>Description</span><textarea value={form.description} onChange={set("description")} rows={3} placeholder="A short note about the piece." /></label>
          <label className="row"><input type="checkbox" checked={!!form.featured} onChange={set("featured")} /><span>Show on home page</span></label>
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
    if (value === passcode) onUnlock();
    else setError(true);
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

/* ═══════════════════════════════════════════════════════════════
   MAIN APP
   ═══════════════════════════════════════════════════════════════ */

function swatchFor(category, map) {
  return map[category] || "#B9BDB0";
}

export default function App() {
  const [loading, setLoading] = useState(true);
  const [meta, setMeta] = useState(SEED_META);
  const [artworks, setArtworks] = useState([]);
  const [page, setPage] = useState("home");
  const [editMode, setEditMode] = useState(false);
  const [editLockOpen, setEditLockOpen] = useState(false);
  const [sort, setSort] = useState("newest");
  const [navOpen, setNavOpen] = useState(false);
  const [modal, setModal] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [lightboxArt, setLightboxArt] = useState(null);
  const [filter, setFilter] = useState("All");
  const [editingHero, setEditingHero] = useState(false);
  const [heroDraft, setHeroDraft] = useState(SEED_META);
  const [pageKey, setPageKey] = useState(0);

  const scrollProgress = useScrollProgress();
  const navScrolled = useNavScrolled();

  // Simple localStorage persistence (no window.storage dependency)
  const persist = useCallback((nextMeta, nextArtworks) => {
    try {
      localStorage.setItem("valen-portfolio-data", JSON.stringify({ meta: nextMeta, artworks: nextArtworks }));
    } catch { /* silently fail */ }
  }, []);

  useEffect(() => {
    try {
      const raw = localStorage.getItem("valen-portfolio-data");
      if (raw) {
        const parsed = JSON.parse(raw);
        setMeta(parsed.meta || SEED_META);
        setArtworks(parsed.artworks || []);
      } else {
        setMeta(SEED_META);
        setArtworks(SEED_ARTWORKS);
        persist(SEED_META, SEED_ARTWORKS);
      }
    } catch {
      setMeta(SEED_META);
      setArtworks(SEED_ARTWORKS);
    } finally {
      setLoading(false);
    }
  }, [persist]);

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
    setPageKey((k) => k + 1);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  /* ── LOADING ── */
  if (loading) {
    return (
      <div className="site" style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "100vh" }}>
        <div className="loading-screen">
          <div className="loading-spinner" />
          <span className="mono dim small">loading portfolio…</span>
        </div>
      </div>
    );
  }

  /* ── RENDER ── */
  return (
    <div className="site">
      <ScrollProgress progress={scrollProgress} />
      <GrainOverlay />
      <Vignette />

      {/* ── NAV ── */}
      <header className={`nav ${navScrolled ? "scrolled" : ""}`}>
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

      {/* ── PAGES ── */}
      {page === "home" ? (
        <main key={`home-${pageKey}`} className="page-transition-enter">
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
                  <h1>
                    <TextSplitReveal text={meta.name} delay={300} />
                    <span className="accent-dot">.</span>
                  </h1>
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
              <div className="hero-piece">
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
              </div>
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
                  <Reveal key={art.id} delay={i * 110}>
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
            <RegistrationMark size={16} className="footer-reg" />
            <p className="mono dim small">{meta.name} — built with crop marks and too much coffee.</p>
          </footer>
        </main>
      ) : (
        <main className="explore page-transition-enter" key={`explore-${pageKey}`}>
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
                <Reveal key={art.id} delay={Math.min(i, 8) * 70}>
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

      {/* ── OVERLAYS ── */}
      {modal !== null && (
        <ArtworkModal initial={modal.art} categories={categories} onClose={() => setModal(null)} onSave={handleSaveArt} />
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
