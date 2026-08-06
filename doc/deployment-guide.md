# Deployment Guide

Step-by-step instructions for deploying Valen Portfolio to free hosting platforms.

---

## Prerequisites

```bash
node --version   # v18+ required
npm --version    # v9+ required
```

---

## Build for Production

```bash
npm run build
```

This creates a `dist/` folder containing:
- `index.html` — single-page entry
- `assets/index-*.css` — optimized CSS (~6KB gzipped)
- `assets/index-*.js` — optimized JS (~71KB gzipped)

---

## Option 1: Vercel (Recommended)

**Via CLI:**
```bash
# Install Vercel CLI (if not already)
npm i -g vercel

# Deploy
vercel --prod
```

**Via GitHub:**
1. Push your code to a GitHub repository
2. Go to [vercel.com](https://vercel.com) → New Project
3. Import your repo
4. Vercel auto-detects Vite:
   - Build command: `npm run build`
   - Output directory: `dist`
5. Click Deploy

**Custom domain:** Dashboard → Settings → Domains → Add your domain

---

## Option 2: Netlify

**Via CLI:**
```bash
npm i -g netlify-cli
netlify deploy --prod --dir=dist
```

**Via dashboard:**
1. Go to [netlify.com](https://netlify.com) → Add new site
2. Connect your GitHub repo
3. Build settings:
   - Build command: `npm run build`
   - Publish directory: `dist`
4. Deploy

**SPA routing fix** — create `public/_redirects`:
```
/*    /index.html   200
```

---

## Option 3: GitHub Pages

1. Add base path to `vite.config.js`:
```js
export default defineConfig({
  base: '/your-repo-name/',
  plugins: [react()],
})
```

2. Build and deploy:
```bash
npm run build
npx gh-pages -d dist
```

---

## Option 4: Cloudflare Pages

1. Push to GitHub
2. Go to [pages.cloudflare.com](https://pages.cloudflare.com)
3. Connect repo
4. Build settings:
   - Framework preset: None
   - Build command: `npm run build`
   - Build output: `dist`
5. Deploy

---

## Post-Deployment Checklist

- [ ] Site loads at your URL
- [ ] Admin accessible at `yoursite.com/#admin`
- [ ] Passcode login works
- [ ] Images load correctly
- [ ] Mobile layout looks correct
- [ ] Lightbox opens and navigates
- [ ] Filter/sort works on Explore page
- [ ] Profile changes persist after refresh

---

## Performance Expectations

| Metric | Target |
|--------|--------|
| First Contentful Paint | < 1.5s |
| Largest Contentful Paint | < 2.5s |
| Total Transfer | ~80KB gzipped |
| Lighthouse Score | 90+ |

---

## Updates After Deployment

1. Make changes locally
2. Test with `npm run dev`
3. Build with `npm run build`
4. Re-deploy:
   - **Vercel:** `vercel --prod` (or auto-deploys on git push)
   - **Netlify:** `netlify deploy --prod --dir=dist`
   - **GitHub Pages:** `npx gh-pages -d dist`
