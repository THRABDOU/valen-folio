import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { supabase } from './supabase';
import {
  Plus, Pencil, Trash2, X, Star, ArrowRight, Menu, Tag,
  Check, ImageOff, ChevronLeft, ChevronRight, Lock, ArrowUpDown,
  LogOut, Settings, Image as ImageIcon, Type, Save, Eye, Upload, Instagram,
} from "lucide-react";

/* ═══════════════════════════════════════════════════════════════
   TOKENS & SEED DATA
   ═══════════════════════════════════════════════════════════════ */
const SWATCHES = ["#4A90FF", "#7B61FF", "#3FA79A", "#6FC3D8", "#A78BFA", "#38BDF8"];
const STORAGE_KEY = "ike-portfolio-data";

function processImageFile(file, maxDim = 1200) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new window.Image();
      img.onload = () => {
        let width = img.naturalWidth;
        let height = img.naturalHeight;
        
        // Scale down if larger than maxDim
        if (width > maxDim || height > maxDim) {
          const ratio = width / height;
          if (width > height) { width = maxDim; height = maxDim / ratio; }
          else { height = maxDim; width = maxDim * ratio; }
        }
        
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(width);
        canvas.height = Math.round(height);
        const ctx = canvas.getContext("2d");
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        
        // Force WebP compression at 0.82 to keep base64 strings tiny for localStorage
        const webp = canvas.toDataURL("image/webp", 0.82);
        resolve(webp.startsWith("data:image/webp") ? webp : canvas.toDataURL("image/jpeg", 0.82));
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  });
}

const SEED_ARTWORKS = [
  { id: "a1", title: "Meridian", category: "red", year: 2025, medium: "Risograph print", imageUrl: "https://picsum.photos/seed/meridian-lanpus/1000/1300", description: "A two-colour riso poster built around a single typographic gesture — the letterforms bend along a horizon line that never quite resolves.", featured: true, tags: ["typography", "riso", "minimal"] },
  { id: "a2", title: "Northbound", category: "deep-blue", year: 2025, medium: "Identity system", imageUrl: "https://picsum.photos/seed/northbound-lanpus/1200/1200", description: "Wordmark, grid and colour system for a fictional outdoor outfitter — built to survive everything from a tote bag to a trailhead sign.", featured: true, tags: ["identity", "outdoor", "wordmark"] },
  { id: "a3", title: "Split Frame", category: "obsidian", year: 2024, medium: "Magazine spread", imageUrl: "https://picsum.photos/seed/splitframe-lanpus/1300/900", description: "A double-page spread exploring how a single photograph can be cropped into two conflicting stories.", featured: true, tags: ["layout", "photography", "print"] },
  { id: "a4", title: "Undertow", category: "lavender", year: 2024, medium: "Digital illustration", imageUrl: "https://picsum.photos/seed/undertow-lanpus/1000/1250", description: "Part of a small series about pressure and depth, drawn entirely in a five-colour palette.", featured: true, tags: ["digital", "colour", "series"] },
  { id: "a5", title: "Ledger", category: "crimson", year: 2024, medium: "Packaging", imageUrl: "https://picsum.photos/seed/ledger-lanpus/1100/1100", description: "Packaging study for a stationery brand — the die-line doubles as the decoration.", featured: false, tags: ["packaging", "die-cut", "minimal"] },
  { id: "a6", title: "Low Static", category: "ember", year: 2023, medium: "Screen print", imageUrl: "https://picsum.photos/seed/lowstatic-lanpus/1000/1400", description: "Gig poster for a three-band bill, printed in two runs on newsprint stock.", featured: false, tags: ["gig", "screen-print", "music"] },
];

const SEED_META = {
  name: "Ike",
  tagline: "Graphic design, forged in late-night ink.",
  heroNote: "Selected work",
  footerQuote: "built with crop marks and too much ink.",
  heroArtId: "",
  instagramUrl: "",
  editPasscode: "rendy",
  themes: [
    // Reds & Pinks
    { id: "red", label: "Red", color: "#E53E3E", family: "Reds & Pinks" },
    { id: "crimson", label: "Crimson", color: "#9B2C2C", family: "Reds & Pinks" },
    { id: "ruby", label: "Ruby", color: "#C53030", family: "Reds & Pinks" },
    { id: "rose", label: "Rose", color: "#F687B3", family: "Reds & Pinks" },
    { id: "magenta", label: "Magenta", color: "#D53F8C", family: "Reds & Pinks" },
    { id: "peach", label: "Peach", color: "#ED8936", family: "Reds & Pinks" },
    { id: "coral", label: "Coral", color: "#FF7F50", family: "Reds & Pinks" },
    { id: "fuchsia", label: "Fuchsia", color: "#E81CFF", family: "Reds & Pinks" },
    { id: "salmon", label: "Salmon", color: "#FC8181", family: "Reds & Pinks" },
    // Yellows & Oranges
    { id: "amber", label: "Amber", color: "#D69E2E", family: "Yellows & Oranges" },
    { id: "gold", label: "Gold", color: "#ECC94B", family: "Yellows & Oranges" },
    { id: "ember", label: "Ember", color: "#DD6B20", family: "Yellows & Oranges" },
    { id: "mustard", label: "Mustard", color: "#B7791F", family: "Yellows & Oranges" },
    { id: "sunset", label: "Sunset", color: "#ED64A6", family: "Yellows & Oranges" },
    { id: "yellow", label: "Yellow", color: "#FAF089", family: "Yellows & Oranges" },
    { id: "tangerine", label: "Tangerine", color: "#DD6B20", family: "Yellows & Oranges" },
    { id: "bronze", label: "Bronze", color: "#B7791F", family: "Yellows & Oranges" },
    // Greens
    { id: "emerald", label: "Emerald", color: "#38A169", family: "Greens" },
    { id: "sage", label: "Sage", color: "#68D391", family: "Greens" },
    { id: "olive", label: "Olive", color: "#749B3E", family: "Greens" },
    { id: "lime", label: "Lime", color: "#9AE6B4", family: "Greens" },
    { id: "forest", label: "Forest", color: "#276749", family: "Greens" },
    { id: "mint", label: "Mint", color: "#81E6D9", family: "Greens" },
    { id: "teal", label: "Teal", color: "#319795", family: "Greens" },
    { id: "pine", label: "Pine", color: "#22543D", family: "Greens" },
    { id: "chartreuse", label: "Chartreuse", color: "#D4DF37", family: "Greens" },
    // Blues
    { id: "blue", label: "Blue", color: "#3182CE", family: "Blues" },
    { id: "deep-blue", label: "Deep Blue", color: "#2B6CB0", family: "Blues" },
    { id: "azure", label: "Azure", color: "#4299E1", family: "Blues" },
    { id: "cobalt", label: "Cobalt", color: "#2C5282", family: "Blues" },
    { id: "cyan", label: "Cyan", color: "#0BC5EA", family: "Blues" },
    { id: "navy", label: "Navy", color: "#1A365D", family: "Blues" },
    { id: "cerulean", label: "Cerulean", color: "#007BA7", family: "Blues" },
    { id: "sky", label: "Sky", color: "#90CDF4", family: "Blues" },
    { id: "sapphire", label: "Sapphire", color: "#0F52BA", family: "Blues" },
    // Purples
    { id: "indigo", label: "Indigo", color: "#4C51BF", family: "Purples" },
    { id: "violet", label: "Violet", color: "#805AD5", family: "Purples" },
    { id: "lavender", label: "Lavender", color: "#B794F4", family: "Purples" },
    { id: "plum", label: "Plum", color: "#553C9A", family: "Purples" },
    { id: "amethyst", label: "Amethyst", color: "#9F7AEA", family: "Purples" },
    { id: "orchid", label: "Orchid", color: "#D6BCFA", family: "Purples" },
    { id: "lilac", label: "Lilac", color: "#E9D8FD", family: "Purples" },
    { id: "mauve", label: "Mauve", color: "#B08D97", family: "Purples" },
    // Monochromes & Neutrals
    { id: "obsidian", label: "Obsidian", color: "#1A202C", family: "Monochromes & Neutrals" },
    { id: "slate", label: "Slate", color: "#4A5568", family: "Monochromes & Neutrals" },
    { id: "ash", label: "Ash", color: "#A0AEC0", family: "Monochromes & Neutrals" },
    { id: "sepia", label: "Sepia", color: "#975A16", family: "Monochromes & Neutrals" },
    { id: "ivory", label: "Ivory", color: "#FFFFF0", family: "Monochromes & Neutrals" },
    { id: "charcoal", label: "Charcoal", color: "#2D3748", family: "Monochromes & Neutrals" },
    { id: "silver", label: "Silver", color: "#CBD5E0", family: "Monochromes & Neutrals" },
    { id: "bone", label: "Bone", color: "#E2E8F0", family: "Monochromes & Neutrals" },
    { id: "coffee", label: "Coffee", color: "#4A3018", family: "Monochromes & Neutrals" },
  ]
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

function ArtCard({ art, index, color, onOpen, dark, themes = [] }) {
  const [imgOk, setImgOk] = useState(true);
  const mediaRef = useRef(null);

  const cats = Array.isArray(art.category) ? art.category : (art.category ? [art.category] : []);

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
    <div className={`art-card ${dark ? "art-card-dark" : ""}`} style={{ "--card-glow": (color || "#B9BDB0") + "30" }}>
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
          {cats.map(c => {
            const theme = themes.find(t => t.id === c);
            return <span key={c} className="swatch-chip" style={{ background: theme?.color || color || "#B9BDB0" }} />;
          })}
          <span className="mono dim">{cats.map(c => themes.find(t => t.id === c)?.label || c).join(" · ")}</span>
        </div>
        <h3 onClick={() => onOpen(art)}>{art.title}</h3>
        <p className="mono dim small">{art.medium} · {art.year}</p>
        {art.tags?.length > 0 && (
          <div className="art-card-tags">
            {art.tags.map((t) => <span key={t} className="art-tag">{t}</span>)}
          </div>
        )}
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   MODALS (used in admin page)
   ═══════════════════════════════════════════════════════════════ */

function ArtworkModal({ initial, themes, onClose, onSave }) {
  const isEdit = !!initial?.id;
  const [form, setForm] = useState(
    initial || { title: "", category: themes[0]?.id || "", year: new Date().getFullYear(), medium: "", imageUrl: "", description: "", featured: false, tags: [] }
  );
  const [tagInput, setTagInput] = useState("");
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));
  const canSave = form.title.trim() && form.imageUrl.trim();

  function addTag(e) {
    if (e.key === "Enter" && tagInput.trim()) {
      e.preventDefault();
      const tag = tagInput.trim().toLowerCase();
      if (!(form.tags || []).includes(tag)) {
        setForm(f => ({ ...f, tags: [...(f.tags || []), tag] }));
      }
      setTagInput("");
    }
  }
  function removeTag(tag) {
    setForm(f => ({ ...f, tags: (f.tags || []).filter(t => t !== tag) }));
  }
  const fileRef = useRef(null);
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
          <div>
            <span className="mono dim small" style={{ display: 'block', marginBottom: 6 }}>Artwork Image</span>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              style={{ display: 'none' }}
              onChange={async (e) => {
                if (e.target.files[0]) {
                  const b64 = await processImageFile(e.target.files[0]);
                  setForm(f => ({ ...f, imageUrl: b64 }));
                }
                e.target.value = "";
              }}
            />
            <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
              <button type="button" className="ghost" style={{ flex: 1, justifyContent: 'center' }} onClick={() => fileRef.current?.click()}>
                <Upload size={14} /> Upload Image
              </button>
              {form.imageUrl && (
                <button type="button" className="ghost" onClick={() => setForm(f => ({ ...f, imageUrl: "" }))}>
                  <Trash2 size={14} /> Remove Image
                </button>
              )}
            </div>
          </div>
          {form.imageUrl && (
            <div className="modal-img-preview">
              <img src={form.imageUrl} alt="Preview" onError={(e) => { e.target.style.display = "none"; }} />
            </div>
          )}
          <div className="modal-grid" style={{ gridTemplateColumns: '1fr' }}>
            <div>
              <span className="mono dim small" style={{ display: 'block', marginBottom: 12 }}>Theme <span className="dim" style={{ opacity: 0.5 }}>(pick up to 3)</span></span>
              <div className="theme-picker-container" style={{ display: 'flex', flexDirection: 'column', gap: 16, maxHeight: 260, overflowY: 'auto', paddingRight: 6 }}>
                {Object.entries(
                  themes.reduce((acc, t) => {
                    const f = t.family || "Other";
                    if (!acc[f]) acc[f] = [];
                    acc[f].push(t);
                    return acc;
                  }, {})
                ).map(([family, group]) => (
                  <div key={family} className="theme-group">
                    <span className="mono dim small" style={{ display: 'block', marginBottom: 8, fontSize: '0.65rem', letterSpacing: '0.05em' }}>{family.toUpperCase()}</span>
                    <div className="theme-picker" style={{ maxHeight: 'none', overflowY: 'visible', paddingRight: 0 }}>
                      {group.map(t => {
                        const cats = Array.isArray(form.category) ? form.category : (form.category ? [form.category] : []);
                        const isSelected = cats.includes(t.id);
                        return (
                          <button
                            key={t.id}
                            type="button"
                            className={`theme-dot ${isSelected ? 'active' : ''}`}
                            style={{ '--dot-color': t.color }}
                            onClick={() => {
                              setForm(f => {
                                const prev = Array.isArray(f.category) ? f.category : (f.category ? [f.category] : []);
                                if (prev.includes(t.id)) {
                                  // Deselect (but keep at least one)
                                  const next = prev.filter(c => c !== t.id);
                                  return { ...f, category: next.length > 0 ? next : prev };
                                } else if (prev.length < 3) {
                                  return { ...f, category: [...prev, t.id] };
                                }
                                return f; // already 3 selected
                              });
                            }}
                            title={t.label}
                          >
                            <span className="theme-dot-inner" />
                            <span className="theme-dot-label">{t.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <label><span>Year</span><input value={form.year} onChange={set("year")} placeholder="2025" inputMode="numeric" /></label>
          </div>
          <label><span>Medium</span><input value={form.medium} onChange={set("medium")} placeholder="Risograph print" /></label>
          <label><span>Description</span><textarea value={form.description} onChange={set("description")} rows={3} placeholder="A short note about the piece." /></label>
          <div>
            <span className="mono dim small" style={{ display: 'block', marginBottom: 6 }}>Tags</span>
            <div className="tag-input-wrap">
              {(form.tags || []).map(t => (
                <span key={t} className="tag-chip">
                  {t}
                  <button type="button" onClick={() => removeTag(t)} className="tag-remove" aria-label={`Remove ${t}`}><X size={10} /></button>
                </span>
              ))}
              <input
                className="tag-input"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={addTag}
                placeholder={(form.tags || []).length === 0 ? "Type a tag + Enter" : "Add more…"}
              />
            </div>
          </div>
          <button
            type="button"
            className={`featured-toggle-btn ${form.featured ? 'active' : ''}`}
            onClick={() => setForm(f => ({ ...f, featured: !f.featured }))}
          >
            <Star size={16} fill={form.featured ? 'currentColor' : 'none'} />
            {form.featured ? 'Featured — shown on home' : 'Add to home page'}
          </button>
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
            {getCatsArray(art.category).map(c => (
              <span key={c} className="swatch-chip" style={{ background: color }} />
            ))}
            {" "}{getCatsArray(art.category).join(" · ")} · {art.medium} · {art.year}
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

function AdminDashboard({ meta, artworks, themes, onUpdateMeta, onUpdateArtworks, onLogout }) {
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

  function handleAddTheme() {
    const id = "theme-" + Date.now();
    setMetaDraft(d => ({
      ...d,
      themes: [...(d.themes || []), { id, label: "New Theme", color: "#6FC3D8" }]
    }));
  }

  function handleUpdateTheme(index, field, value) {
    setMetaDraft(d => {
      const newThemes = [...(d.themes || [])];
      newThemes[index] = { ...newThemes[index], [field]: value };
      if (field === 'label') {
        newThemes[index].id = value.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      }
      return { ...d, themes: newThemes };
    });
  }

  function handleDeleteTheme(index) {
    setMetaDraft(d => {
      const newThemes = [...(d.themes || [])];
      newThemes.splice(index, 1);
      return { ...d, themes: newThemes };
    });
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
    { id: "artworks", label: "Artworks", icon: <ImageIcon size={16} /> },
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
            <Eye size={14} /> <span>Preview Site</span>
          </a>
          <button className="ghost admin-logout-btn" onClick={() => { onLogout(); window.location.hash = ""; }}>
            <LogOut size={14} /> <span>Log out</span>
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
                  placeholder="Ike"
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
                <label className="mono dim small">Footer Quote</label>
                <input
                  value={metaDraft.footerQuote || ""}
                  onChange={(e) => setMetaDraft((d) => ({ ...d, footerQuote: e.target.value }))}
                  placeholder="built with crop marks and too much ink."
                />
                <span className="admin-hint">Shown at the bottom of the page, after your name.</span>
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
                        {getCatsArray(art.category).map(c => (
                          <span key={c} className="swatch-chip" style={{ background: (themes || []).find(t => t.id === c)?.color || "#B9BDB0" }} />
                        ))}
                        <strong>{art.title}</strong>
                      </div>
                      <span className="mono dim small">{getCatsArray(art.category).map(c => (themes || []).find(t => t.id === c)?.label || c).join(" · ")} · {art.medium} · {art.year}</span>
                    </div>
                    <div className="admin-art-controls">
                      <button
                        className={`admin-feat-btn ${art.featured ? "active" : ""}`}
                        onClick={() => toggleFeatured(art)}
                        title={art.featured ? "Remove from featured" : "Feature on home"}
                      >
                        <Star size={14} fill={art.featured ? "#4A90FF" : "none"} color={art.featured ? "#4A90FF" : "currentColor"} />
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
                  placeholder="rendy"
                />
                <span className="admin-hint">Used to access this dashboard. Keep it secret.</span>
              </div>
              <div className="admin-field">
                <label className="mono dim small">Instagram URL</label>
                <input
                  value={metaDraft.instagramUrl || ""}
                  onChange={(e) => setMetaDraft((d) => ({ ...d, instagramUrl: e.target.value }))}
                  placeholder="https://instagram.com/yourusername"
                />
                <span className="admin-hint">Your Instagram profile link. Shown in the footer so visitors can follow you.</span>
              </div>
              <div className="admin-field">
                <label className="mono dim small">Admin URL</label>
                <div className="admin-url-display mono dim small">
                  {window.location.origin}/#admin
                </div>
                <span className="admin-hint">Bookmark this URL — it's not linked anywhere on the public site.</span>
              </div>
              <div className="admin-field">
                <label className="mono dim small">Main Hero Image</label>
                <select value={metaDraft.heroArtId || ""} onChange={(e) => setMetaDraft(d => ({ ...d, heroArtId: e.target.value }))} className="hero-select">
                  <option value="">Default (Most recent featured)</option>
                  {artworks.filter(a => a.featured).map(a => (
                    <option key={a.id} value={a.id}>{a.title}</option>
                  ))}
                </select>
                <span className="admin-hint">Choose which featured image appears huge at the top of the home page.</span>
              </div>
              <div className="admin-field">
                <label className="mono dim small">Custom Themes</label>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, background: 'var(--wall-2)', padding: 12, borderRadius: 8, border: '1px solid var(--line)' }}>
                  {(metaDraft.themes || []).map((t, i) => (
                    <div key={i} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                      <input type="color" value={t.color} onChange={(e) => handleUpdateTheme(i, 'color', e.target.value)} style={{ padding: 0, width: 28, height: 28, border: 'none', borderRadius: 4, cursor: 'pointer', background: 'none' }} />
                      <input type="text" value={t.label} onChange={(e) => handleUpdateTheme(i, 'label', e.target.value)} placeholder="Theme Name" style={{ flex: 1, padding: '4px 8px', fontSize: '0.85rem' }} />
                      <button type="button" className="ghost" onClick={() => handleDeleteTheme(i)} style={{ padding: 4 }}><Trash2 size={14} /></button>
                    </div>
                  ))}
                  <button type="button" className="ghost" onClick={handleAddTheme} style={{ alignSelf: 'flex-start', marginTop: 4, fontSize: '0.8rem' }}><Plus size={14} /> Add Theme</button>
                </div>
                <span className="admin-hint">These themes act as categories for your portfolio pieces.</span>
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
        <ArtworkModal initial={modal.art} themes={metaDraft.themes?.length ? metaDraft.themes : themes} onClose={() => setModal(null)} onSave={handleSaveArt} />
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
  const cats = Array.isArray(category) ? category : (category ? [category] : []);
  for (const c of cats) {
    if (map[c]) return map[c];
  }
  return "#B9BDB0";
}

function getCatsArray(category) {
  return Array.isArray(category) ? category : (category ? [category] : []);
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
  const [tagFilter, setTagFilter] = useState(null);

  const allTags = useMemo(() => {
    const set = new Set();
    artworks.forEach(a => (a.tags || []).forEach(t => set.add(t)));
    return [...set].sort();
  }, [artworks]);
  const [pageKey, setPageKey] = useState(0);

  // Admin
  const hashRoute = useHashRoute();
  const isAdminRoute = hashRoute === "admin";
  const [adminAuthed, setAdminAuthed] = useState(false);

  const scrollProgress = useScrollProgress();
  const navScrolled = useNavScrolled();

  const persist = useCallback(async (nextMeta, nextArtworks) => {
    try {
      // Local backup
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ meta: nextMeta, artworks: nextArtworks }));

      // Sync meta to Supabase
      await supabase.from('config').upsert({ id: 'meta', data: nextMeta });

      // Upsert each artwork
      const rows = nextArtworks.map(art => ({ id: art.id, data: art }));
      if (rows.length > 0) {
        await supabase.from('artworks').upsert(rows);
      }

      // Get current cloud artwork IDs to prune deleted ones
      const { data: cloudRows } = await supabase.from('artworks').select('id');
      if (cloudRows) {
        const nextIds = new Set(nextArtworks.map(a => a.id));
        const toDelete = cloudRows.filter(r => !nextIds.has(r.id)).map(r => r.id);
        if (toDelete.length > 0) {
          await supabase.from('artworks').delete().in('id', toDelete);
        }
      }
    } catch (err) {
      console.error("Failed to save data to Supabase:", err);
      alert("Error saving data to the cloud. Check your connection.");
    }
  }, []);

  useEffect(() => {
    // 1. Optimistic Fast Load from Local Cache (instant, no network wait)
    let cachedMeta = SEED_META;
    let cachedArtworks = SEED_ARTWORKS;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        cachedMeta = { ...SEED_META, ...(parsed.meta || {}) };
        if (!cachedMeta.themes || cachedMeta.themes.length < 50) {
          cachedMeta.themes = SEED_META.themes;
        }
        cachedArtworks = parsed.artworks || SEED_ARTWORKS;
      }
    } catch (e) { /* use defaults */ }

    setMeta(cachedMeta);
    setArtworks(cachedArtworks);
    setLoading(false);

    // 2. Background Cloud Sync — Supabase is the source of truth
    async function syncCloud() {
      try {
        const { data: metaRow } = await supabase.from('config').select('data').eq('id', 'meta').single();

        if (metaRow?.data) {
          // Cloud has data — use it
          const cloudMeta = { ...SEED_META, ...metaRow.data };
          if (!cloudMeta.themes || cloudMeta.themes.length < 50) {
            cloudMeta.themes = SEED_META.themes;
            supabase.from('config').upsert({ id: 'meta', data: cloudMeta }).then(() => {});
          }

          const { data: artRows } = await supabase.from('artworks').select('data');
          const cloudArts = (artRows || []).map(r => r.data);
          cloudArts.sort((a, b) => (b.id > a.id ? 1 : -1));

          setMeta(cloudMeta);
          setArtworks(cloudArts);

          // Update local cache
          localStorage.setItem(STORAGE_KEY, JSON.stringify({ meta: cloudMeta, artworks: cloudArts }));
        } else {
          // Cloud is empty — seed it with cached data
          await supabase.from('config').upsert({ id: 'meta', data: cachedMeta });
          const rows = cachedArtworks.map(art => ({ id: art.id, data: art }));
          if (rows.length > 0) {
            await supabase.from('artworks').upsert(rows);
          }
          console.log("Initial cloud sync complete — uploaded local data to Supabase.");
        }
      } catch (err) {
        console.error("Supabase sync failed:", err);
      }
    }

    syncCloud();
  }, []);

  const categories = useMemo(() => {
    const seen = [];
    artworks.forEach((a) => {
      const cats = Array.isArray(a.category) ? a.category : (a.category ? [a.category] : []);
      cats.forEach(c => { if (c && !seen.includes(c)) seen.push(c); });
    });
    return seen;
  }, [artworks]);

  const colorMap = useMemo(() => {
    const themesList = meta.themes || SEED_META.themes;
    const m = {};
    categories.forEach((c, i) => {
      const theme = themesList.find(t => t.id === c);
      m[c] = theme?.color || SWATCHES[i % SWATCHES.length];
    });
    return m;
  }, [categories, meta.themes]);

  const featured = useMemo(() => artworks.filter((a) => a.featured), [artworks]);
  const heroArt = useMemo(() => {
    if (meta.heroArtId) {
      const picked = featured.find(a => a.id === meta.heroArtId);
      if (picked) return picked;
    }
    return featured[0] || null;
  }, [featured, meta.heroArtId]);
  const restFeatured = useMemo(() => featured.filter(a => a !== heroArt), [featured, heroArt]);

  useEffect(() => {
    if (filter !== "All" && !categories.includes(filter)) setFilter("All");
  }, [categories, filter]);

  const filteredExplore = useMemo(() => {
    let base = filter === "All" ? artworks : artworks.filter((a) => {
      const cats = Array.isArray(a.category) ? a.category : (a.category ? [a.category] : []);
      return cats.includes(filter);
    });
    if (tagFilter) base = base.filter(a => (a.tags || []).includes(tagFilter));
    const sorted = [...base];
    if (sort === "newest") sorted.sort((a, b) => (Number(b.year) || 0) - (Number(a.year) || 0));
    else if (sort === "oldest") sorted.sort((a, b) => (Number(a.year) || 0) - (Number(b.year) || 0));
    else if (sort === "az") sorted.sort((a, b) => a.title.localeCompare(b.title));
    return sorted;
  }, [artworks, filter, sort, tagFilter]);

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
    if (page === p) {
      setNavOpen(false);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    setPage(p);
    setNavOpen(false);
    window.scrollTo(0, 0); // Instant scroll to prevent animation lag on mobile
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
          themes={meta.themes || SEED_META.themes}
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
          <RegistrationMark size={18} />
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
        <main className="page-transition-enter">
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
                    {getCatsArray(heroArt.category).map(c => {
                      const theme = (meta.themes || SEED_META.themes).find(t => t.id === c);
                      return <span key={c} className="swatch-chip" style={{ background: theme?.color || swatchFor(c, colorMap) }} />;
                    })}
                    {" "}{getCatsArray(heroArt.category).map(c => (meta.themes || SEED_META.themes).find(t => t.id === c)?.label || c).join(" · ")} · {heroArt.medium} · {heroArt.year}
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
                {restFeatured.map((art, i) => {
                  const themesList = meta.themes || SEED_META.themes;
                  return (
                    <Reveal key={art.id} delay={i * 110}>
                      <ArtCard
                        art={art}
                        index={artworks.findIndex((a) => a.id === art.id)}
                        color={swatchFor(art.category, colorMap)}
                        onOpen={setLightboxArt}
                        themes={themesList}
                        dark
                      />
                    </Reveal>
                  );
                })}
              </div>
            </section>
          )}

          <footer className="site-footer">
            <RegistrationMark size={16} className="footer-reg" />
            <p className="mono dim small">{meta.name} — {meta.footerQuote || "built with crop marks and too much ink."}</p>
            {meta.instagramUrl && (
              <a href={meta.instagramUrl} target="_blank" rel="noopener noreferrer" className="footer-instagram" title="Instagram">
                <Instagram size={18} />
              </a>
            )}
          </footer>
        </main>
      ) : (
        <main className="explore page-transition-enter">
          <div className="explore-head">
            <div>
              <h1 className="mono">Everything</h1>
              <p className="mono dim">{filteredExplore.length} piece{filteredExplore.length !== 1 ? "s" : ""}</p>
            </div>
          </div>

          <div className="filter-row">
            <div className="chip-group">
              <button className={filter === "All" ? "chip active" : "chip"} onClick={() => setFilter("All")}>All</button>
              {categories.map((c) => {
                const themesList = meta.themes || SEED_META.themes;
                const theme = themesList.find(t => t.id === c);
                return (
                  <button key={c} className={filter === c ? "chip active" : "chip"} onClick={() => setFilter(c)}>
                    <span className="swatch-chip" style={{ background: theme?.color || colorMap[c] }} /> {theme?.label || c}
                  </button>
                );
              })}
            </div>
            {allTags.length > 0 && (
              <div className="chip-group" style={{ marginTop: 4 }}>
                <button className={!tagFilter ? 'chip tag-filter-chip active' : 'chip tag-filter-chip'} onClick={() => setTagFilter(null)}><Tag size={11} /> All tags</button>
                {allTags.map(t => (
                  <button key={t} className={tagFilter === t ? 'chip tag-filter-chip active' : 'chip tag-filter-chip'} onClick={() => setTagFilter(t)}>
                    {t}
                  </button>
                ))}
              </div>
            )}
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
              {filteredExplore.map((art, i) => {
                const themesList = meta.themes || SEED_META.themes;
                return (
                  <Reveal key={art.id} delay={Math.min(i, 8) * 70}>
                      <ArtCard
                        art={art}
                        index={artworks.findIndex((a) => a.id === art.id)}
                        color={swatchFor(art.category, colorMap)}
                        onOpen={setLightboxArt}
                        themes={themesList}
                      />
                  </Reveal>
                );
              })}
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
