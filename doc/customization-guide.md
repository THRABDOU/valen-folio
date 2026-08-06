# Customization Guide

Everything about changing the look and feel of your Valen portfolio.

---

## Color Tokens

All colors are defined as CSS custom properties in `src/index.css`. Change these to re-theme the entire site:

```css
:root {
  --wall: #0a0c10;           /* Main background */
  --wall-2: #12151c;         /* Card / surface background */
  --wall-3: #1a1e28;         /* Lightbox media background */
  --matte: #f3eee2;          /* Primary text */
  --matte-2: #e9e2d2;        /* Secondary surfaces */
  --ink: #ff6a45;            /* Accent (coral) */
  --ink-glow: rgba(255, 106, 69, 0.35);  /* Glow effects */
  --soft: #7a7e72;           /* Muted text */
  --soft-light: #b9bdb0;     /* Light muted text */
  --line: rgba(243, 238, 226, 0.08);      /* Subtle borders */
  --line-bright: rgba(243, 238, 226, 0.16); /* Active borders */
}
```

### Example: Blue accent theme
```css
:root {
  --ink: #4a9eff;
  --ink-glow: rgba(74, 158, 255, 0.35);
}
```

### Example: Warm light theme
```css
:root {
  --wall: #faf8f4;
  --wall-2: #f0ede6;
  --matte: #1a1a1a;
  --soft: #888;
  --ink: #e85530;
}
```

---

## Category Colors (Swatch Rail)

Categories are auto-assigned colors from the swatch array in `src/App.jsx`:

```js
const SWATCHES = ["#FF6A45", "#E3A73E", "#3FA79A", "#8D7CD8", "#E48FB0", "#6FA8D8"];
```

Colors cycle: the 1st category gets swatch 0, 2nd gets swatch 1, etc. To add or change colors, edit this array.

---

## Typography

Three font families are loaded from Google Fonts:

| Font | Role | Where to change |
|------|------|----------------|
| **Fraunces** | Headings (h1–h4) | `h1, h2, h3, h4 { font-family: ... }` |
| **Space Grotesk** | Body text, buttons | `body { font-family: ... }` |
| **IBM Plex Mono** | Metadata, labels | `.mono { font-family: ... }` |

To swap fonts:
1. Update the `@import` URL at the top of `src/index.css`
2. Change the `font-family` values in the corresponding CSS rules

---

## Animations

### Disable all animations
Add this to your `index.css`:
```css
* { animation: none !important; transition: none !important; }
```

### Adjust animation speed
Find the easing curves at the top of `index.css`:
```css
:root {
  --ease-out-expo: cubic-bezier(0.16, 1, 0.3, 1);
  --spring: cubic-bezier(0.34, 1.56, 0.64, 1);
}
```

### Disable film grain
Remove or comment out the `<GrainOverlay />` component in `App.jsx`.

### Disable vignette
Remove the `<Vignette />` component in `App.jsx`.

---

## Seed Data

Default artworks and profile info are in `src/App.jsx`:

```js
const SEED_META = {
  name: "Valen",
  tagline: "Graphic design, forged in late-night ink.",
  heroNote: "Selected work",
  logoUrl: "",
  editPasscode: "valen2025",
};
```

These load only on first visit (when localStorage is empty). After that, data comes from localStorage.

**To reset:** Clear `valen-portfolio-data` from localStorage in browser DevTools.

---

## Deployment Customization

### Custom domain on Vercel
1. Deploy with `npx vercel --prod`
2. Go to your Vercel dashboard → Settings → Domains
3. Add your domain and update DNS

### Base path (for GitHub Pages)
If deploying to `username.github.io/repo-name/`:
```js
// vite.config.js
export default defineConfig({
  base: '/repo-name/',
  plugins: [react()],
})
```

### Environment-specific title
Edit the `<title>` tag in `index.html`:
```html
<title>Your Name — Design Portfolio</title>
```
