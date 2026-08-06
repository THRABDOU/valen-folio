# Valen Portfolio — README

> A premium, cinematic graphic-design portfolio built with **React 19 + Vite 6**.  
> Dark theme. Crop-mark aesthetic. Jaw-dropping animations.

---

## Quick Start

```bash
# Install dependencies
npm install

# Run locally
npm run dev
# → http://localhost:5173

# Build for production
npm run build
# → outputs to dist/
```

## Deploy (Free)

**Vercel (recommended):**
```bash
npx vercel --prod
```
Or push to GitHub and connect the repo at [vercel.com](https://vercel.com). Vercel auto-detects Vite.

**Netlify:**
```bash
npx netlify deploy --prod --dir=dist
```

**GitHub Pages:**
Add `base: '/repo-name/'` to `vite.config.js`, then push the `dist/` folder.

---

## Project Structure

```
valen-folio/
├── doc/                         # Documentation
│   ├── README.md                # This file
│   ├── admin-guide.md           # How to use the admin dashboard
│   ├── customization-guide.md   # Theming, tokens, branding
│   ├── valen-folio-specs.md     # Full technical specs
│   └── lanpus-portfolio.jsx     # Original mockup (reference)
├── src/
│   ├── main.jsx                 # React entry point
│   ├── App.jsx                  # All components + admin dashboard
│   └── index.css                # Complete design system
├── index.html                   # Root HTML
├── package.json                 # Dependencies
└── vite.config.js               # Vite config
```

---

## Features

| Feature | Description |
|---------|-------------|
| **Cinematic animations** | Text split reveal, 3D card tilt, scroll progress, film grain |
| **Hidden admin dashboard** | Full CMS at `#admin` — not visible to visitors |
| **Adaptive images** | Any aspect ratio (landscape, portrait, square) displays correctly |
| **Mobile-first** | Responsive from 320px to 4K, touch-friendly, notch-safe |
| **Lightbox** | Ken Burns zoom, keyboard nav (← → Esc), swipe-ready |
| **Category filters** | Filter + sort artworks on the Explore page |
| **localStorage** | Data persists across sessions, no backend needed |
| **Accessibility** | Focus traps, aria labels, reduced-motion support |

---

## Tech Stack

| Layer | Tool | Why |
|-------|------|-----|
| Framework | React 19 | Component model, hooks |
| Bundler | Vite 6 | Fast dev server, optimized builds |
| Icons | Lucide React | Consistent, tree-shakeable SVG icons |
| Fonts | Google Fonts | Fraunces, Space Grotesk, IBM Plex Mono |
| Styling | Vanilla CSS | Full control, no extra deps |
| Storage | localStorage | Zero-cost persistence |
| Hosting | Vercel / Netlify | Free tier, global CDN |

---

## License

Personal portfolio project. Not intended for redistribution.
