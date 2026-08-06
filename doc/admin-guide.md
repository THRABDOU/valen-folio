# Admin Dashboard Guide

The admin dashboard is where you manage your entire portfolio — artworks, profile info, branding, and security settings. **It's completely hidden from visitors.**

---

## Accessing the Dashboard

1. Navigate to: `https://yoursite.com/#admin`
2. Enter your passcode (default: `valen2025`)
3. You're in

> **Tip:** Bookmark the `#admin` URL — there are no links to it on your public site.

---

## Dashboard Tabs

### 1. Profile & Branding

This controls what visitors see on your home page.

| Field | Where It Appears | Example |
|-------|-----------------|---------|
| **Display Name** | Hero heading, nav bar, footer | `Valen` |
| **Tagline / Quote** | Below the hero heading | `Graphic design, forged in late-night ink.` |
| **Logo URL** | Nav bar (replaces the crosshair icon) | `https://i.imgur.com/logo.png` |
| **Section Label** | Small text above the hero heading | `Selected work` |

**To save:** Click the **Save Profile** button after making changes.

**Logo tips:**
- Use a transparent PNG or SVG
- Keep it under 60px tall — it scales automatically
- Leave the field empty to use the default crosshair icon
- The logo preview appears below the input after you paste a URL

---

### 2. Artworks

This is your portfolio content manager.

#### Adding a piece
1. Click **+ Add Piece** (top right)
2. Fill in:
   - **Title** — the artwork name
   - **Image URL** — direct link to the image (use Imgur, Cloudinary, etc.)
   - **Category** — typed freely; matching categories get the same color
   - **Year** — when it was made
   - **Medium** — technique or material
   - **Description** — shown in the lightbox (optional)
   - **Show on home page** — toggle to feature it on the home hero/wall
3. Click **Add to portfolio**

#### Editing a piece
Click the ✏️ pencil icon on any artwork row → same form as adding.

#### Deleting a piece
Click the 🗑️ trash icon → confirm deletion. **This can't be undone.**

#### Featuring a piece
Click the ⭐ star icon to toggle. Featured pieces appear on:
- The **home page hero** (first featured piece gets the big spot)
- The **"The wall"** section (remaining featured pieces)

#### Image tips
- **Any aspect ratio works** — the platform auto-detects portrait, landscape, and square
- Use high-quality images (1000px+ on the longest side)
- Recommended hosts: [Imgur](https://imgur.com), [Cloudinary](https://cloudinary.com), [imgbb](https://imgbb.com)
- Always use **direct image URLs** (ending in .jpg, .png, .webp)

---

### 3. Settings

| Setting | What It Does |
|---------|-------------|
| **Admin Passcode** | Change the password needed to access this dashboard |
| **Admin URL** | Shows the full URL to access the admin — copy it for bookmarking |

> ⚠️ **Important:** If you change the passcode, make sure you remember the new one. There's no recovery mechanism.

---

## Workflow: Setting Up Your Portfolio

1. Go to `#admin` → log in
2. **Profile tab** → set your name, tagline, and (optionally) logo
3. **Artworks tab** → add your pieces, mark the best ones as featured
4. **Preview** → click "Preview Site" in the header to see the public view
5. **Deploy** → push to Vercel / Netlify

---

## Mobile Admin

The admin dashboard is fully responsive:
- Tabs and forms adapt to mobile screens
- Artwork thumbnails shrink for smaller viewports
- Button icons remain visible even when text labels hide

---

## Data Storage

All data lives in your **browser's localStorage** under the key `valen-portfolio-data`. This means:

- ✅ Data persists across page refreshes
- ✅ Works offline after first load
- ⚠️ Data is specific to each browser/device
- ⚠️ Clearing browser data will reset everything to defaults

**To backup:** Open browser DevTools → Application → Local Storage → copy the `valen-portfolio-data` value.
