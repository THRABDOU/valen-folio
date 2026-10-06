import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import portfolioData from './data.json';
import {
  Plus, Pencil, Trash2, X, Star, ArrowRight, Menu, Tag,
  Check, ImageOff, ChevronLeft, ChevronRight, ChevronDown, Lock, ArrowUpDown,
  LogOut, Settings, Image as ImageIcon, Type, Save, Eye, Upload, Instagram,
} from "lucide-react";

/* ═══════════════════════════════════════════════════════════════
   TOKENS & SEED DATA
   ═══════════════════════════════════════════════════════════════ */
const SWATCHES = ["#4A90FF", "#7B61FF", "#3FA79A", "#6FC3D8", "#A78BFA", "#38BDF8"];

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

const SEED_ARTWORKS = portfolioData.artworks;
const SEED_META = portfolioData.meta;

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
    let ticking = false;
    const fn = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          const h = document.documentElement.scrollHeight - window.innerHeight;
          setProgress(h > 0 ? window.scrollY / h : 0);
          ticking = false;
        });
        ticking = true;
      }
    };
    window.addEventListener("scroll", fn, { passive: true });
    return () => window.removeEventListener("scroll", fn);
  }, []);
  return progress;
}

function useNavScrolled() {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    let ticking = false;
    const fn = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          setScrolled(window.scrollY > 40);
          ticking = false;
        });
        ticking = true;
      }
    };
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

function ScrollProgress() {
  const progress = useScrollProgress();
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
   HERO SHOWCASE — cinematic banner curtain-wipe slider
   GPU-only (transform/opacity), progress-bar driven, swipeable
   ═══════════════════════════════════════════════════════════════ */

const HERO_INTERVAL = 4200; // ms each banner stays on screen

function HeroCarousel({ items, colorMap, themes, onOpen }) {
  const [active, setActive] = useState(0);
  const [prev, setPrev] = useState(null);
  const [dir, setDir] = useState(1);
  const [hovered, setHovered] = useState(false);
  const [touching, setTouching] = useState(false);
  const [inView, setInView] = useState(true);
  const [ratio, setRatio] = useState(null);
  const reduced = useReducedMotion();
  const rootRef = useRef(null);
  const touchRef = useRef(null);
  const n = items.length;

  // Keep index valid if the banner list changes
  useEffect(() => { if (active >= n) { setActive(0); setPrev(null); } }, [n, active]);

  // Pause autoplay while the hero is off-screen (saves battery on weak phones)
  useEffect(() => {
    const el = rootRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const obs = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: 0.15 });
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const go = useCallback((target, d) => {
    if (n < 2) return;
    const nx = ((target % n) + n) % n;
    if (nx === active) return;
    setPrev(active);
    setDir(d);
    setActive(nx);
  }, [n, active]);

  const next = useCallback(() => go(active + 1, 1), [go, active]);
  const back = useCallback(() => go(active - 1, -1), [go, active]);

  const paused = hovered || touching || !inView || reduced;
  const autoplay = n > 1 && !reduced;

  function onTouchStart(e) {
    const t = e.touches[0];
    touchRef.current = { x: t.clientX, y: t.clientY };
    setTouching(true);
  }
  function onTouchEnd(e) {
    setTouching(false);
    const start = touchRef.current;
    touchRef.current = null;
    if (!start) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
      dx < 0 ? next() : back();
    }
  }

  if (n === 0) return null;
  const art = items[Math.min(active, n - 1)];
  const words = (art.title || "").split(/\s+/).filter(Boolean);
  const catLabels = getCatsArray(art.category).map(c => themes.find(t => t.id === c)?.label || c);

  return (
    <div
      ref={rootRef}
      className={`hero-showcase ${paused ? "is-paused" : ""}`}
      style={{ "--hs-interval": `${HERO_INTERVAL}ms` }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
      onTouchCancel={() => setTouching(false)}
      aria-roledescription="carousel"
      aria-label="Featured banners"
    >
      <div className="hs-stage" style={{ aspectRatio: ratio || "21 / 9" }}>
        {items.map((it, i) => {
          let state = "is-idle";
          if (i === active) state = `is-active ${dir > 0 ? "from-right" : "from-left"}`;
          else if (i === prev) state = `is-leaving ${dir > 0 ? "to-left" : "to-right"}`;
          return (
            <button
              key={it.id}
              type="button"
              className={`hs-slide ${state}`}
              onClick={() => onOpen(it)}
              aria-hidden={i !== active}
              tabIndex={i === active ? 0 : -1}
              aria-label={`Open ${it.title}`}
            >
              <span className="hs-curtain">
                <span className="hs-parallax">
                  <img
                    className="hs-img"
                    src={it.imageUrl}
                    alt={it.title}
                    decoding="async"
                    draggable="false"
                    onLoad={i === 0 ? (e) => {
                      const { naturalWidth: w, naturalHeight: h } = e.currentTarget;
                      if (w && h && !ratio) setRatio(Math.min(3.2, Math.max(1.6, w / h)));
                    } : undefined}
                  />
                </span>
              </span>
            </button>
          );
        })}

        <CropCorners />

        {n > 1 && (
          <div className="hs-progress">
            {items.map((it, i) => (
              <button
                key={it.id}
                type="button"
                className={`hs-seg ${i === active ? "is-active" : ""} ${i < active ? "is-done" : ""}`}
                onClick={() => go(i, i > active ? 1 : -1)}
                aria-label={`Show ${it.title}`}
              >
                <span className="hs-seg-track">
                  <span
                    key={i === active ? `run-${active}` : "idle"}
                    className="hs-seg-fill"
                    onAnimationEnd={i === active && autoplay ? (e) => { if (e.animationName === "hs-progress") next(); } : undefined}
                  />
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="hs-info">
        <div className="hs-info-main" key={`info-${art.id}`}>
          <span className="hs-counter mono">
            <span className="hs-counter-now">{String(active + 1).padStart(2, "0")}</span>
            <span className="hs-counter-total">/ {String(n).padStart(2, "0")}</span>
          </span>
          <h2 className="hs-title">
            {words.map((w, i) => (
              <span className="hs-word" key={i}>
                <span style={{ animationDelay: `${0.22 + i * 0.07}s` }}>{w}</span>
              </span>
            ))}
          </h2>
          <p className="hs-meta mono dim">
            {getCatsArray(art.category).map(c => (
              <span key={c} className="swatch-chip" style={{ background: colorMap[c] || "#B9BDB0" }} />
            ))}
            <span>{catLabels.join(" · ")}{art.year ? ` · ${art.year}` : ""}</span>
          </p>
        </div>
        <div className="hs-controls">
          <button type="button" className="hs-cta" onClick={() => onOpen(art)}>
            View piece <ArrowRight size={14} />
          </button>
          {n > 1 && (
            <>
              <button type="button" className="hs-arrow" onClick={back} aria-label="Previous banner"><ChevronLeft size={18} /></button>
              <button type="button" className="hs-arrow" onClick={next} aria-label="Next banner"><ChevronRight size={18} /></button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   ART CARD — with 3D tilt + cursor-following shine
   ═══════════════════════════════════════════════════════════════ */

function ArtCard({ art, index, color, onOpen, dark, themes = [] }) {
  const [imgOk, setImgOk] = useState(true);
  const mediaRef = useRef(null);

  const cats = Array.isArray(art.category) ? art.category : (art.category ? [art.category] : []);

  const isMobile = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(max-width: 768px)').matches;

  const handleMouseMove = useCallback((e) => {
    if (isMobile) return;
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
  }, [isMobile]);

  const handleMouseLeave = useCallback(() => {
    if (isMobile) return;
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
    initial ? { ...initial, gallery: initial.gallery || [] } : { title: "", category: themes[0]?.id || "", year: new Date().getFullYear(), medium: "", imageUrl: "", description: "", featured: false, tags: [], format: "poster", gallery: [] }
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
  const galleryFileRef = useRef(null);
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
                  try {
                    const res = await fetch('/api/upload', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ base64: b64, filename: form.title || e.target.files[0].name }),
                    });
                    if (res.ok) {
                      const { url } = await res.json();
                      setForm(f => ({ ...f, imageUrl: url }));
                    } else {
                      // Fallback: use base64 directly (works in dev preview)
                      setForm(f => ({ ...f, imageUrl: b64 }));
                    }
                  } catch {
                    // API not available (deployed site) — use base64
                    setForm(f => ({ ...f, imageUrl: b64 }));
                  }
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
          <div style={{ marginTop: 16 }}>
            <span className="mono dim small" style={{ display: 'block', marginBottom: 6 }}>Gallery Images (Optional)</span>
            <input
              ref={galleryFileRef}
              type="file"
              accept="image/*"
              style={{ display: 'none' }}
              onChange={async (e) => {
                if (e.target.files[0]) {
                  const b64 = await processImageFile(e.target.files[0]);
                  try {
                    const res = await fetch('/api/upload', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ base64: b64, filename: "gallery-" + (form.title || e.target.files[0].name) }),
                    });
                    if (res.ok) {
                      const { url } = await res.json();
                      setForm(f => ({ ...f, gallery: [...(f.gallery || []), url] }));
                    } else {
                      setForm(f => ({ ...f, gallery: [...(f.gallery || []), b64] }));
                    }
                  } catch {
                    setForm(f => ({ ...f, gallery: [...(f.gallery || []), b64] }));
                  }
                }
                e.target.value = "";
              }}
            />
            <div className="gallery-thumbs">
              {(form.gallery || []).map((gUrl, idx) => (
                <div key={idx} className="gallery-thumb">
                  <img src={gUrl} alt={`Gallery ${idx}`} />
                  <button type="button" onClick={() => setForm(f => ({ ...f, gallery: f.gallery.filter((_, i) => i !== idx) }))}>
                    <X size={12} />
                  </button>
                </div>
              ))}
              <button type="button" className="gallery-thumb-add" onClick={() => galleryFileRef.current?.click()}>
                <Plus size={16} />
              </button>
            </div>
          </div>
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
          <label>
            <span>Format</span>
            <select value={form.format || "poster"} onChange={set("format")} style={{ width: '100%', padding: '8px 10px', background: 'var(--wall-2)', color: 'var(--matte)', border: '1px solid var(--line-bright)', borderRadius: 6, fontFamily: 'inherit', fontSize: '0.85rem' }}>
              <option value="poster">Poster</option>
              <option value="banner">Banner</option>
              <option value="logo">Logo</option>
              <option value="mockup">Mockup</option>
              <option value="other">Other</option>
            </select>
          </label>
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

function Lightbox({ art, colorMap, onClose, onNav, position }) {
  useEscapeKey(onClose);
  useBodyScrollLock(true);
  const trapRef = useFocusTrap(true);
  const [galleryIndex, setGalleryIndex] = useState(0);

  const allImages = [art.imageUrl, ...(art.gallery || [])];

  useEffect(() => {
    setGalleryIndex(0);
  }, [art.id]);

  useEffect(() => {
    const fn = (e) => {
      if (e.key === "ArrowRight") {
        if (galleryIndex < allImages.length - 1) setGalleryIndex(prev => prev + 1);
        else onNav(1);
      }
      if (e.key === "ArrowLeft") {
        if (galleryIndex > 0) setGalleryIndex(prev => prev - 1);
        else onNav(-1);
      }
    };
    window.addEventListener("keydown", fn);
    return () => window.removeEventListener("keydown", fn);
  }, [onNav, galleryIndex, allImages.length]);

  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <button className="lightbox-close-fixed" onClick={onClose} aria-label="Close"><X size={24} /></button>
      <div className="lightbox" role="dialog" aria-modal="true" aria-label={art.title} ref={trapRef}>
        <div className="lightbox-media">
          <img key={`img-${art.id}-${galleryIndex}`} src={allImages[galleryIndex]} alt={`${art.title} ${galleryIndex + 1}`} className="lightbox-fade-in" />
          {allImages.length > 1 && (
            <div className="lightbox-dots">
              {allImages.map((_, i) => (
                <button
                  key={i}
                  className={`lightbox-dot ${i === galleryIndex ? 'active' : ''}`}
                  onClick={() => setGalleryIndex(i)}
                  aria-label={`View image ${i + 1}`}
                />
              ))}
            </div>
          )}
          {position && (
            <>
              <button className="lightbox-nav lightbox-nav-prev" onClick={() => onNav(-1)} aria-label="Previous piece"><ChevronLeft size={20} /></button>
              <button className="lightbox-nav lightbox-nav-next" onClick={() => onNav(1)} aria-label="Next piece"><ChevronRight size={20} /></button>
            </>
          )}
        </div>
        <div className="lightbox-info">
          <div key={`info-${art.id}`} className="lightbox-fade-in">
            <span className="mono dim row">
              {getCatsArray(art.category).map(c => (
                <span key={c} className="swatch-chip" style={{ background: colorMap[c] || '#B9BDB0' }} />
              ))}
              {" "}{getCatsArray(art.category).join(" · ")} · {art.medium} · {art.year}
              {position && <span className="lightbox-pos">{position}</span>}
            </span>
            <h2>{art.title}</h2>
            {art.description && <p>{art.description}</p>}
          </div>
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
  const [formatFilter, setFormatFilter] = useState("All");

  const allTags = useMemo(() => {
    const set = new Set();
    artworks.forEach(a => (a.tags || []).forEach(t => set.add(t)));
    return [...set].sort();
  }, [artworks]);
  const [pageKey, setPageKey] = useState(0);

  // Admin — only available on localhost
  const hashRoute = useHashRoute();
  const isLocal = typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
  const isAdminRoute = hashRoute === "admin";
  const [adminAuthed, setAdminAuthed] = useState(false);

  const navScrolled = useNavScrolled();

  const persist = useCallback(async (nextMeta, nextArtworks) => {
    if (!isLocal) return;
    try {
      const res = await fetch('/api/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ meta: nextMeta, artworks: nextArtworks }),
      });
      if (!res.ok) throw new Error('Save failed');
    } catch (err) {
      console.error("Failed to save:", err);
      alert("Error saving. Is the admin server running? (npm run admin)");
    }
  }, [isLocal]);

  // Load data — comes from data.json (static import), no network needed
  useEffect(() => {
    setMeta(SEED_META);
    setArtworks(SEED_ARTWORKS);
    setLoading(false);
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
  // Hero showcase = banners only (featured first, pinned hero piece first of all)
  const heroItems = useMemo(() => {
    const banners = artworks.filter(a => a.format === "banner");
    banners.sort((a, b) => {
      if (a.id === meta.heroArtId) return -1;
      if (b.id === meta.heroArtId) return 1;
      return (b.featured ? 1 : 0) - (a.featured ? 1 : 0);
    });
    return banners.slice(0, 6);
  }, [artworks, meta.heroArtId]);
  const restFeatured = useMemo(() => {
    const heroIds = new Set(heroItems.map(a => a.id));
    return featured.filter(a => !heroIds.has(a.id));
  }, [featured, heroItems]);

  useEffect(() => {
    if (filter !== "All" && !categories.includes(filter)) setFilter("All");
  }, [categories, filter]);

  const formats = useMemo(() => {
    const seen = new Set();
    artworks.forEach(a => { if (a.format) seen.add(a.format); });
    return [...seen];
  }, [artworks]);

  const filteredExplore = useMemo(() => {
    let base = filter === "All" ? artworks : artworks.filter((a) => {
      const cats = Array.isArray(a.category) ? a.category : (a.category ? [a.category] : []);
      return cats.includes(filter);
    });
    if (tagFilter) base = base.filter(a => (a.tags || []).includes(tagFilter));
    if (formatFilter !== "All") base = base.filter(a => (a.format || "poster") === formatFilter);
    const sorted = [...base];
    if (sort === "newest") sorted.sort((a, b) => {
      if (b.year !== a.year) return (Number(b.year) || 0) - (Number(a.year) || 0);
      return b.id.localeCompare(a.id);
    });
    else if (sort === "oldest") sorted.sort((a, b) => {
      if (a.year !== b.year) return (Number(a.year) || 0) - (Number(b.year) || 0);
      return a.id.localeCompare(b.id);
    });
    else if (sort === "az") sorted.sort((a, b) => a.title.localeCompare(b.title));
    return sorted;
  }, [artworks, filter, sort, tagFilter, formatFilter]);

  // Group filtered artworks by format for sectioned layout
  const groupedByFormat = useMemo(() => {
    const order = ["banner", "poster", "logo", "mockup", "other"];
    const labels = { banner: "Banners", poster: "Posters", logo: "Logos", mockup: "Mockups", other: "Other" };
    const groups = {};
    filteredExplore.forEach(art => {
      const fmt = art.format || "poster";
      if (!groups[fmt]) groups[fmt] = [];
      groups[fmt].push(art);
    });
    return order.filter(f => groups[f]).map(f => ({ key: f, label: labels[f] || f, items: groups[f] }));
  }, [filteredExplore]);

  const homeList = useMemo(() => [...heroItems, ...restFeatured], [heroItems, restFeatured]);
  const lightboxList = page === "home" ? homeList : filteredExplore;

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
    if (!isLocal) {
      return (
        <div className="site" style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "100vh", flexDirection: "column", gap: 16 }}>
          <Lock size={32} strokeWidth={1.2} />
          <h2 style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 400 }}>Admin is localhost only</h2>
          <p className="mono dim small" style={{ maxWidth: 400, textAlign: 'center' }}>Run <code style={{ background: 'var(--wall-3)', padding: '2px 8px', borderRadius: 4 }}>npm run admin</code> on your machine, then open <code style={{ background: 'var(--wall-3)', padding: '2px 8px', borderRadius: 4 }}>localhost:5173/#admin</code></p>
        </div>
      );
    }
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
      <ScrollProgress />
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

            {heroItems.length > 0 ? (
              <HeroCarousel items={heroItems} colorMap={colorMap} themes={meta.themes || SEED_META.themes} onOpen={setLightboxArt} />
            ) : (
              <div className="empty-hero">
                <p>No banners yet — add a piece with the “Banner” format to fill this space.</p>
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
              <a href={meta.instagramUrl} target="_blank" rel="noopener noreferrer" className="instagram-cta">
                <span className="ig-icon"><Instagram size={18} /></span>
                <span>{meta.instagramUrl.replace(/^https?:\/\/(www\.)?instagram\.com\//, '@').replace(/\/$/, '') || 'Instagram'}</span>
                <span className="ig-arrow"><ArrowRight size={14} /></span>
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
            {formats.length > 0 && (
              <div className="chip-group" style={{ marginTop: 4 }}>
                <button className={formatFilter === "All" ? 'chip format-chip active' : 'chip format-chip'} onClick={() => setFormatFilter("All")}>All formats</button>
                {["poster", "banner", "logo", "mockup", "other"].filter(f => formats.includes(f) || artworks.some(a => (a.format || "poster") === f)).map(f => (
                  <button key={f} className={formatFilter === f ? 'chip format-chip active' : 'chip format-chip'} onClick={() => setFormatFilter(f)}>
                    {f.charAt(0).toUpperCase() + f.slice(1)}s
                  </button>
                ))}
              </div>
            )}
            <label className="sort-select mono dim">
              <ArrowUpDown size={12} className="sort-select-icon" />
              <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort pieces">
                <option value="newest">Newest first</option>
                <option value="oldest">Oldest first</option>
                <option value="az">A – Z</option>
              </select>
              <ChevronDown size={12} className="sort-select-chevron" />
            </label>
          </div>

          {allTags.length > 0 && (
            <div className="tag-filter-section">
              <div className="tag-filter-row">
                <span className="tag-filter-label"><Tag size={11} /> Tags</span>
                {tagFilter && (
                  <button className="tag-chip-filter active" onClick={() => setTagFilter(null)}>
                    {tagFilter} <X size={10} />
                  </button>
                )}
                {allTags.filter(t => t !== tagFilter).slice(0, 15).map(t => (
                  <button key={t} className="tag-chip-filter" onClick={() => setTagFilter(t)}>
                    {t}
                  </button>
                ))}
              </div>
            </div>
          )}

          {filteredExplore.length === 0 ? (
            <div className="empty-hero">
              <p>{artworks.length === 0 ? "Nothing here yet." : "Nothing matches these filters."}</p>
            </div>
          ) : (
            groupedByFormat.map(group => (
              <section key={group.key} className="format-section">
                {groupedByFormat.length > 1 && (
                  <div className="format-section-header">
                    <h3 className="mono">{group.label}</h3>
                    <span className="mono dim small">{group.items.length} piece{group.items.length !== 1 ? "s" : ""}</span>
                  </div>
                )}
                <div className={`gallery-grid explore-grid format-grid-${group.key}`}>
                  {group.items.map((art, i) => {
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
              </section>
            ))
          )}

          <footer className="site-footer">
            <RegistrationMark size={16} className="footer-reg" />
            <p className="mono dim small">{meta.name} — {meta.footerQuote || "built with crop marks and too much ink."}</p>
            {meta.instagramUrl && (
              <a href={meta.instagramUrl} target="_blank" rel="noopener noreferrer" className="instagram-cta">
                <span className="ig-icon"><Instagram size={18} /></span>
                <span>{meta.instagramUrl.replace(/^https?:\/\/(www\.)?instagram\.com\//, '@').replace(/\/$/, '') || 'Instagram'}</span>
                <span className="ig-arrow"><ArrowRight size={14} /></span>
              </a>
            )}
          </footer>
        </main>
      )}

      {/* ── LIGHTBOX ONLY (no edit overlays on public) ── */}
      {lightboxArt && (
        <Lightbox
          art={lightboxArt}
          colorMap={colorMap}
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
