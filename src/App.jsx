import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import {
  Plus, Pencil, Trash2, X, Star, ArrowRight, Menu,
  Check, ImageOff, ChevronLeft, ChevronRight, Lock, ArrowUpDown,
  LogOut, Settings, Image, Type, Save, Eye, Upload,
} from "lucide-react";

/* ═══════════════════════════════════════════════════════════════
   TOKENS & SEED DATA
   ═══════════════════════════════════════════════════════════════ */
const SWATCHES = ["#FF6A45", "#E3A73E", "#3FA79A", "#8D7CD8", "#E48FB0", "#6FA8D8"];
const STORAGE_KEY = "valen-portfolio-data";

function processImageFile(file, maxWidth = 1200) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        let { width, height } = img;
        if (width > maxWidth || height > maxWidth) {
          const ratio = width / height;
          if (width > height) { width = maxWidth; height = maxWidth / ratio; }
          else { height = maxWidth; width = maxWidth * ratio; }
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", 0.75));
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  });
}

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
  logoUrl: "",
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

/** Reads URL hash for routing: #admin → admin page */
function useHashRoute() {
  const [hash, setHash] = useState(window.location.hash.slice(1) || "");
  useEffect(() => {
    const fn = () => setHash(window.location.hash.slice(1) || "");
    window.addEventListener("hashchange", fn);
    return () => window.removeEventListener("hashchange", fn);
  }, []);
  return hash;
}

/* ═══════════════════════════════════════════════════════════════
   ANIMATION COMPONENTS
   ═══════════════════════════════════════════════════════════════ */

function ScrollProgress({ progress }) {
  return <div className="scroll-progress" style={{ transform: `scaleX(${progress})` }} />;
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
      ([entry]) => { if (entry.isIntersecting) { setVisible(true); obs.disconnect(); } },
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
   ADAPTIVE IMAGE — detects aspect ratio and adapts
   ═══════════════════════════════════════════════════════════════ */

function AdaptiveImage({ src, alt, className = "", onError, ...props }) {
  const [ratio, setRatio] = useState(null);
  const [failed, setFailed] = useState(false);

  const handleLoad = useCallback((e) => {
    const { naturalWidth, naturalHeight } = e.target;
    if (naturalWidth && naturalHeight) {
      setRatio(naturalWidth / naturalHeight);
    }
  }, []);

  const handleError = useCallback(() => {
    setFailed(true);
    onError?.();
  }, [onError]);

  if (failed) return null;

  // Determine orientation class
  let orientClass = "img-square";
  if (ratio) {
    if (ratio > 1.25) orientClass = "img-landscape";
    else if (ratio < 0.8) orientClass = "img-portrait";
  }

  return (
    <img
      src={src}
      alt={alt}
      className={`${className} ${orientClass}`}
      onLoad={handleLoad}
      onError={handleError}
      loading="lazy"
      {...props}
    />
  );
}

/* ═══════════════════════════════════════════════════════════════
   ART CARD — with 3D tilt + cursor-following shine
   ═══════════════════════════════════════════════════════════════ */

function ArtCard({ art, index, color, onOpen, dark }) {
  const [imgOk, setImgOk] = useState(true);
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
    <div className={`art-card ${dark ? "art-card-dark" : ""}`} style={{ "--card-glow": color + "30" }}>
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
          <AdaptiveImage src={art.imageUrl} alt={art.title} onError={() => setImgOk(false)} />
        ) : (
          <div className="art-card-fallback">
            <ImageOff size={22} strokeWidth={1.4} />
            <span>image unavailable</span>
          </div>
        )}
        <CropCorners />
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
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   MODALS (used in admin page)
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
          <label>
            <span>Artwork Image</span>
            <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
              <label className="ghost" style={{ cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 6, flex: 1, justifyContent: 'center' }}>
                <Upload size={14} /> Upload Image
                <input 
                  type="file" 
                  accept="image/*" 
                  style={{ display: 'none' }}
                  onChange={async (e) => {
                    if (e.target.files[0]) {
                      const b64 = await processImageFile(e.target.files[0]);
                      setForm(f => ({ ...f, imageUrl: b64 }));
                    }
                  }} 
                />
              </label>
              {form.imageUrl && (
                <button type="button" className="ghost" onClick={() => setForm(f => ({ ...f, imageUrl: "" }))}>
                  <Trash2 size={14} /> Remove Image
                </button>
              )}
            </div>
          </label>
          {form.imageUrl && (
            <div className="admin-logo-preview" style={{ marginTop: -10 }}>
              <img src={form.imageUrl} style={{ height: 60 }} alt="Preview" onError={(e) => { e.target.style.display = "none"; }} />
            </div>
          )}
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
      <button className="lightbox-close-fixed" onClick={onClose} aria-label="Close"><X size={24} /></button>
      <div className="lightbox" role="dialog" aria-modal="true" aria-label={art.title} ref={trapRef}>
        <div className="lightbox-media">
          <img src={art.imageUrl} alt={art.title} />
          <CropCorners />
          {position && (
            <>
              <button className="lightbox-nav lightbox-nav-prev" onClick={() => onNav(-1)} aria-label="Previous piece"><ChevronLeft size={20} /></button>
              <button className="lightbox-nav lightbox-nav-next" onClick={() => onNav(1)} aria-label="Next piece"><ChevronRight size={20} /></button>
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

/* ═══════════════════════════════════════════════════════════════
   ADMIN LOGIN GATE
   ═══════════════════════════════════════════════════════════════ */

function AdminLogin({ passcode, onUnlock }) {
  const [value, setValue] = useState("");
  const [error, setError] = useState(false);

  function submit(e) {
    e.preventDefault();
    if (value === passcode) onUnlock();
    else setError(true);
  }

  return (
    <div className="admin-login-wrap">
      <div className="admin-login-card">
        <div className="admin-login-icon"><Lock size={28} strokeWidth={1.5} /></div>
        <h2>Admin Access</h2>
        <p className="mono dim small">Enter your passcode to manage the portfolio.</p>
        <form onSubmit={submit}>
          <input
            type="password"
            autoFocus
            value={value}
            onChange={(e) => { setValue(e.target.value); setError(false); }}
            placeholder="Enter passcode"
            className="admin-login-input"
          />
          {error && <p className="field-error mono" style={{ marginTop: 8 }}>Wrong passcode — try again.</p>}
          <button type="submit" className="primary admin-login-btn" disabled={!value}>
            <Lock size={14} /> Unlock Dashboard
          </button>
        </form>
        <button className="ghost admin-back-btn" onClick={() => { window.location.hash = ""; }}>
          ← Back to portfolio
        </button>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   ADMIN DASHBOARD — full management page
   ═══════════════════════════════════════════════════════════════ */

function AdminDashboard({ meta, artworks, categories, colorMap, onUpdateMeta, onUpdateArtworks, onLogout }) {
  const [activeTab, setActiveTab] = useState("profile");
  const [metaDraft, setMetaDraft] = useState(meta);
  const [metaSaved, setMetaSaved] = useState(false);
  const [modal, setModal] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  // Sync draft when meta changes externally
  useEffect(() => { setMetaDraft(meta); }, [meta]);

  function saveProfile() {
    onUpdateMeta(metaDraft);
    setMetaSaved(true);
    setTimeout(() => setMetaSaved(false), 2000);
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
    onUpdateArtworks(next);
    setModal(null);
  }

  function handleDelete() {
    onUpdateArtworks(artworks.filter((a) => a.id !== deleteTarget.id));
    setDeleteTarget(null);
  }

  function toggleFeatured(art) {
    onUpdateArtworks(artworks.map((a) => (a.id === art.id ? { ...a, featured: !a.featured } : a)));
  }

  const tabs = [
    { id: "profile", label: "Profile", icon: <Type size={16} /> },
    { id: "artworks", label: "Artworks", icon: <Image size={16} /> },
    { id: "settings", label: "Settings", icon: <Settings size={16} /> },
  ];

  return (
    <div className="admin-dashboard">
      {/* Header */}
      <header className="admin-header">
        <div className="admin-header-left">
          <RegistrationMark size={18} />
          <span className="admin-title">Dashboard</span>
        </div>
        <div className="admin-header-right">
          <a href={window.location.origin} target="_blank" rel="noopener noreferrer" className="ghost admin-preview-btn" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 6 }}>
            <Eye size={14} /> Preview Site
          </a>
          <button className="ghost admin-logout-btn" onClick={onLogout}>
            <LogOut size={14} /> Log out
          </button>
        </div>
      </header>

      {/* Tab nav */}
      <nav className="admin-tabs">
        {tabs.map((t) => (
          <button
            key={t.id}
            className={`admin-tab ${activeTab === t.id ? "active" : ""}`}
            onClick={() => setActiveTab(t.id)}
          >
            {t.icon} {t.label}
          </button>
        ))}
      </nav>

      {/* Tab content */}
      <div className="admin-content">
        {activeTab === "profile" && (
          <div className="admin-panel page-transition-enter">
            <h2>Profile & Branding</h2>
            <p className="mono dim small">Edit how your portfolio appears to visitors.</p>

            <div className="admin-form">
              <div className="admin-field">
                <label className="mono dim small">Display Name</label>
                <input
                  value={metaDraft.name}
                  onChange={(e) => setMetaDraft((d) => ({ ...d, name: e.target.value }))}
                  placeholder="Valen"
                />
                <span className="admin-hint">Shown in the hero heading and navigation.</span>
              </div>

              <div className="admin-field">
                <label className="mono dim small">Tagline / Quote</label>
                <input
                  value={metaDraft.tagline}
                  onChange={(e) => setMetaDraft((d) => ({ ...d, tagline: e.target.value }))}
                  placeholder="Graphic design, forged in late-night ink."
                />
                <span className="admin-hint">Displayed below your name on the home page.</span>
              </div>

              <div className="admin-field">
                <label className="mono dim small">Logo Image</label>
                <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                  <label className="ghost" style={{ cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 6, flex: 1, justifyContent: 'center' }}>
                    <Upload size={14} /> Upload Logo
                    <input 
                      type="file" 
                      accept="image/*" 
                      style={{ display: 'none' }}
                      onChange={async (e) => {
                        if (e.target.files[0]) {
                          const b64 = await processImageFile(e.target.files[0], 400);
                          setMetaDraft(d => ({ ...d, logoUrl: b64 }));
                        }
                      }} 
                    />
                  </label>
                  {metaDraft.logoUrl && (
                    <button type="button" className="ghost" onClick={() => setMetaDraft(d => ({ ...d, logoUrl: "" }))}>
                      <Trash2 size={14} /> Remove Logo
                    </button>
                  )}
                </div>
                <span className="admin-hint">Optional logo image shown in the navigation bar. Replaces the crosshair icon.</span>
                {metaDraft.logoUrl && (
                  <div className="admin-logo-preview">
                    <img src={metaDraft.logoUrl} alt="Logo preview" onError={(e) => { e.target.style.display = "none"; }} />
                  </div>
                )}
              </div>

              <div className="admin-field">
                <label className="mono dim small">Section Label</label>
                <input
                  value={metaDraft.heroNote || ""}
                  onChange={(e) => setMetaDraft((d) => ({ ...d, heroNote: e.target.value }))}
                  placeholder="Selected work"
                />
                <span className="admin-hint">Small label above the hero heading.</span>
              </div>

              <div className="admin-actions">
                <button className="primary" onClick={saveProfile}>
                  <Save size={14} /> {metaSaved ? "Saved!" : "Save Profile"}
                </button>
              </div>
            </div>
          </div>
        )}

        {activeTab === "artworks" && (
          <div className="admin-panel page-transition-enter">
            <div className="admin-panel-header">
              <div>
                <h2>Artworks</h2>
                <p className="mono dim small">{artworks.length} piece{artworks.length !== 1 ? "s" : ""} in portfolio</p>
              </div>
              <button className="primary" onClick={() => setModal({ art: null })}>
                <Plus size={14} /> Add Piece
              </button>
            </div>

            {artworks.length === 0 ? (
              <div className="admin-empty">
                <Upload size={32} strokeWidth={1.2} />
                <p>No artworks yet. Add your first piece to get started.</p>
              </div>
            ) : (
              <div className="admin-art-list">
                {artworks.map((art, i) => (
                  <div key={art.id} className="admin-art-item">
                    <div className="admin-art-thumb">
                      <img src={art.imageUrl} alt={art.title} onError={(e) => { e.target.style.display = "none"; }} />
                    </div>
                    <div className="admin-art-info">
                      <div className="admin-art-top-row">
                        <span className="mono dim small">{String(i + 1).padStart(2, "0")}</span>
                        <span className="swatch-chip" style={{ background: colorMap[art.category] || "#B9BDB0" }} />
                        <strong>{art.title}</strong>
                      </div>
                      <span className="mono dim small">{art.category} · {art.medium} · {art.year}</span>
                    </div>
                    <div className="admin-art-controls">
                      <button
                        className={`admin-feat-btn ${art.featured ? "active" : ""}`}
                        onClick={() => toggleFeatured(art)}
                        title={art.featured ? "Remove from featured" : "Feature on home"}
                      >
                        <Star size={14} fill={art.featured ? "#FF6A45" : "none"} color={art.featured ? "#FF6A45" : "currentColor"} />
                      </button>
                      <button className="admin-edit-btn" onClick={() => setModal({ art })} title="Edit">
                        <Pencil size={14} />
                      </button>
                      <button className="admin-delete-btn" onClick={() => setDeleteTarget(art)} title="Delete">
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === "settings" && (
          <div className="admin-panel page-transition-enter">
            <h2>Settings</h2>
            <p className="mono dim small">Security and access configuration.</p>
            <div className="admin-form">
              <div className="admin-field">
                <label className="mono dim small">Admin Passcode</label>
                <input
                  type="password"
                  value={metaDraft.editPasscode}
                  onChange={(e) => setMetaDraft((d) => ({ ...d, editPasscode: e.target.value }))}
                  placeholder="valen2025"
                />
                <span className="admin-hint">Used to access this dashboard. Keep it secret.</span>
              </div>
              <div className="admin-field">
                <label className="mono dim small">Admin URL</label>
                <div className="admin-url-display mono dim small">
                  {window.location.origin}/#admin
                </div>
                <span className="admin-hint">Bookmark this URL — it's not linked anywhere on the public site.</span>
              </div>
              <div className="admin-actions">
                <button className="primary" onClick={saveProfile}>
                  <Save size={14} /> {metaSaved ? "Saved!" : "Save Settings"}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Modals */}
      {modal !== null && (
        <ArtworkModal initial={modal.art} categories={categories} onClose={() => setModal(null)} onSave={handleSaveArt} />
      )}
      {deleteTarget && (
        <ConfirmDelete art={deleteTarget} onCancel={() => setDeleteTarget(null)} onConfirm={handleDelete} />
      )}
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
  const [sort, setSort] = useState("newest");
  const [navOpen, setNavOpen] = useState(false);
  const [lightboxArt, setLightboxArt] = useState(null);
  const [filter, setFilter] = useState("All");
  const [pageKey, setPageKey] = useState(0);

  // Admin
  const hashRoute = useHashRoute();
  const isAdminRoute = hashRoute === "admin";
  const [adminAuthed, setAdminAuthed] = useState(false);

  const scrollProgress = useScrollProgress();
  const navScrolled = useNavScrolled();

  const persist = useCallback((nextMeta, nextArtworks) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ meta: nextMeta, artworks: nextArtworks }));
    } catch { /* silently fail */ }
  }, []);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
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

  function handleUpdateMeta(newMeta) {
    setMeta(newMeta);
    persist(newMeta, artworks);
  }

  function handleUpdateArtworks(next) {
    setArtworks(next);
    persist(meta, next);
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

  /* ── ADMIN ROUTE ── */
  if (isAdminRoute) {
    if (!adminAuthed) {
      return (
        <div className="site">
          <AdminLogin passcode={meta.editPasscode} onUnlock={() => setAdminAuthed(true)} />
        </div>
      );
    }
    return (
      <div className="site">
        <AdminDashboard
          meta={meta}
          artworks={artworks}
          categories={categories}
          colorMap={colorMap}
          onUpdateMeta={handleUpdateMeta}
          onUpdateArtworks={handleUpdateArtworks}
          onLogout={() => { setAdminAuthed(false); window.location.hash = ""; }}
        />
      </div>
    );
  }

  /* ── PUBLIC PORTFOLIO ── */
  return (
    <div className="site">
      <ScrollProgress progress={scrollProgress} />
      <GrainOverlay />
      <Vignette />

      {/* ── NAV — clean, no edit toggle visible ── */}
      <header className={`nav ${navScrolled ? "scrolled" : ""}`}>
        <button className="brand" onClick={() => goto("home")}>
          {meta.logoUrl ? (
            <img src={meta.logoUrl} alt={meta.name} className="brand-logo" onError={(e) => { e.target.style.display = "none"; }} />
          ) : (
            <RegistrationMark size={18} />
          )}
          <span>{meta.name}</span>
        </button>
        <nav className={`nav-links ${navOpen ? "nav-links-open" : ""}`}>
          <button className={page === "home" ? "active" : ""} onClick={() => goto("home")}>Home</button>
          <button className={page === "explore" ? "active" : ""} onClick={() => goto("explore")}>Explore</button>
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
              <h1>
                <TextSplitReveal text={meta.name} delay={300} />
                <span className="accent-dot">.</span>
              </h1>
              <p className="tagline">{meta.tagline}</p>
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
                      onOpen={setLightboxArt}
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
            </div>
          ) : (
            <div className="gallery-grid explore-grid">
              {filteredExplore.map((art, i) => (
                <Reveal key={art.id} delay={Math.min(i, 8) * 70}>
                  <ArtCard
                    art={art}
                    index={artworks.findIndex((a) => a.id === art.id)}
                    color={swatchFor(art.category, colorMap)}
                    onOpen={setLightboxArt}
                  />
                </Reveal>
              ))}
            </div>
          )}
        </main>
      )}

      {/* ── LIGHTBOX ONLY (no edit overlays on public) ── */}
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
    </div>
  );
}
