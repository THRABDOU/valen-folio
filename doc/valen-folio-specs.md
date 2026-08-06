# Valen Portfolio — Design & Technical Specs

> **Type:** Single-page graphic-design portfolio  
> **Stack:** React 19 + Vite 6 + Vanilla CSS  
> **Deployment:** Vercel (free tier) via `vercel --prod` or GitHub integration  
> **Passcode:** `valen2025`

---

## 1. Design Tokens

| Token | Value | Usage |
|-------|-------|-------|
| `--wall` | `#0a0c10` | Primary background |
| `--wall-2` | `#12151c` | Card / modal surfaces |
| `--wall-3` | `#1a1e28` | Lightbox media bg |
| `--matte` | `#f3eee2` | Primary text (warm paper) |
| `--matte-2` | `#e9e2d2` | Fallback image bg |
| `--ink` | `#ff6a45` | Accent (coral registration ink) |
| `--ink-glow` | `rgba(255,106,69,0.35)` | Glow / focus rings |
| `--soft` | `#7a7e72` | Secondary text |
| `--soft-light` | `#b9bdb0` | Tertiary text |
| `--line` | `rgba(243,238,226,0.08)` | Subtle borders |
| `--line-bright` | `rgba(243,238,226,0.16)` | Active borders |

### Swatch Rail
| Index | Hex | Category (default mapping) |
|-------|-----|----------------------------|
| 0 | `#FF6A45` | Poster |
| 1 | `#E3A73E` | Branding |
| 2 | `#3FA79A` | Editorial |
| 3 | `#8D7CD8` | Illustration |
| 4 | `#E48FB0` | (flexible) |
| 5 | `#6FA8D8` | (flexible) |

---

## 2. Typography

| Role | Family | Weight | Size |
|------|--------|--------|------|
| Display / headings | Fraunces (serif, opsz 9-144) | 300–600 | `clamp(3rem, 10vw, 6.5rem)` |
| Body / UI | Space Grotesk | 300–700 | 0.85–1.1rem |
| Monospace / metadata | IBM Plex Mono | 300–500 | 0.72–0.8rem |

---

## 3. Animation System

### Easing Curves
| Name | Curve | Usage |
|------|-------|-------|
| `--ease-out-expo` | `cubic-bezier(0.16, 1, 0.3, 1)` | Primary reveal/slide |
| `--ease-out-quart` | `cubic-bezier(0.25, 1, 0.5, 1)` | Hover transitions |
| `--spring` | `cubic-bezier(0.34, 1.56, 0.64, 1)` | Toggle / bounce effects |
| `--ease-in-out-quint` | `cubic-bezier(0.83, 0, 0.17, 1)` | Page transitions |

### Animation Inventory

| Animation | Trigger | Duration | Details |
|-----------|---------|----------|---------|
| **Text Split Reveal** | Page load | 45ms stagger per char | Each char slides up from 100% + rotateX(-80deg). Delay starts at 300ms. |
| **Hero fade-slide-up** | Page load | 0.8s | `translateY(16px)` → 0, opacity 0→1, staggered delays |
| **Scroll Reveal** | IntersectionObserver at 10% | 0.8s | `translateY(40px)` → 0, `blur(6px)` → 0, configurable delay |
| **3D Card Tilt** | Mouse move on card | Continuous | `perspective(800px)`, ±6deg rotateX/Y following cursor |
| **Card Shine** | Mouse move | Continuous | Radial gradient follows `--mouse-x` / `--mouse-y` |
| **Card Glow Bleed** | Hover | 0.5s | `box-shadow` with category swatch color at 18% opacity |
| **Crop Corner Expand** | Hover | 0.4s expo | Corners shift 4px outward |
| **Scroll Progress** | Scroll | Frame-accurate | `scaleX()` bar with gradient shimmer |
| **Accent Dot Pulse** | Infinite | 3s | Opacity 1→0.5→1, scale 1→1.3→1 |
| **Lightbox Entrance** | Open | 0.6s expo | `scale(0.9)` → 1, `blur(10px)` → 0 |
| **Modal Entrance** | Open | 0.5s expo | `translateY(24px) scale(0.96)` → identity |
| **Overlay Backdrop** | Open | 0.4s expo | `blur(0)` → `blur(12px)` ramp |
| **Ken Burns** | Lightbox open | 20s alt infinite | Slow zoom 1 → 1.04 |
| **Close Button Spin** | Hover | 0.3s spring | `scale(1.1) rotate(90deg)` |
| **Nav Shrink** | Scroll > 40px | 0.4s expo | Padding reduces, bg opacity increases |
| **Shimmer Border** | Hero hover | 4s infinite | Gradient position sweep 0→100→0 |
| **Film Grain** | Always on | Static noise | SVG `feTurbulence` at 2.8% opacity, overlay blend |
| **Vignette** | Always on | Static | Radial gradient, transparent center → dark edges |
| **Page Transition** | Page switch | 0.7s expo | `translateY(30px)` + `blur(8px)` → clear |

### Reduced Motion
All animations collapse to instant when `prefers-reduced-motion: reduce` via media query override.

---

## 4. Component Map

```
App
├── ScrollProgress         — fixed top bar, scaleX driven by scroll
├── GrainOverlay           — SVG feTurbulence noise, fixed overlay
├── Vignette               — radial gradient edge darkening
├── Nav                    — sticky, blur backdrop, shrinks on scroll
│   ├── RegistrationMark   — SVG crosshair, rotates on brand hover
│   └── EditToggle         — labeled switch with spring-animated thumb
├── Page: Home
│   ├── Hero
│   │   ├── TextSplitReveal — per-character staggered 3D reveal
│   │   ├── HeroMedia      — featured image with shimmer border
│   │   └── CropCorners    — expanding corner brackets
│   └── Wall Section
│       └── ArtCard[]      — 3D tilt + shine + glow bleed
│           ├── card-shine  — radial gradient follows cursor
│           └── CropCorners
├── Page: Explore
│   ├── ChipGroup          — filter by category with active fill
│   ├── SortSelect         — newest/oldest/A-Z
│   └── ArtCard[]
├── Lightbox               — cinematic entrance, Ken Burns zoom
├── ArtworkModal           — add/edit form with focus trap
├── ConfirmDelete          — small danger modal
└── EditLock               — passcode gate for edit mode
```

---

## 5. Responsive Breakpoints

| Breakpoint | Changes |
|------------|---------|
| `≤ 768px` | Burger nav, column nav links, reduced hero padding, 2-col grid at 160px min |
| `≤ 480px` | Forced 2-col grid, hero text caps at 2.4rem |

---

## 6. Persistence

- **Engine:** `localStorage` (no backend)
- **Key:** `"valen-portfolio-data"`
- **Shape:** `{ meta: {...}, artworks: [...] }`
- **Seed data:** 6 artworks (4 featured), loads on first visit

---

## 7. Deployment

```bash
# Local dev
npm run dev          # http://localhost:5173

# Build
npm run build        # outputs to dist/

# Deploy via Vercel CLI
npx vercel --prod

# Or: push to GitHub → connect repo in vercel.com
```

### Vercel Config (auto-detected)
- **Framework:** Vite
- **Build:** `npm run build`
- **Output:** `dist`
- **No environment variables needed**

---

## 8. Accessibility

- Full keyboard navigation with focus trapping in all modals/lightbox
- `aria-modal`, `aria-label`, `aria-pressed` on all interactive overlays
- `prefers-reduced-motion` disables all animations
- Focus-visible outlines with ink color + 3px offset
- Semantic heading hierarchy (single `<h1>` per page)
- Image alt text from artwork titles
