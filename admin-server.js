import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import crypto from 'crypto';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = 3001;

// Paths
const DATA_FILE = path.join(__dirname, 'src', 'data.json');
const ARTWORKS_DIR = path.join(__dirname, 'public', 'artworks');

// Ensure artworks directory exists
if (!fs.existsSync(ARTWORKS_DIR)) {
  fs.mkdirSync(ARTWORKS_DIR, { recursive: true });
}

// Middleware
app.use(express.json({ limit: '50mb' }));

// ─── GET /api/data ──────────────────────────────────────
// Returns the current portfolio data
app.get('/api/data', (req, res) => {
  try {
    const raw = fs.readFileSync(DATA_FILE, 'utf-8');
    res.json(JSON.parse(raw));
  } catch (err) {
    res.status(500).json({ error: 'Failed to read data file' });
  }
});

// ─── POST /api/save ─────────────────────────────────────
// Saves the full portfolio data (meta + artworks) to data.json
app.post('/api/save', (req, res) => {
  try {
    const { meta, artworks } = req.body;
    if (!meta || !artworks) {
      return res.status(400).json({ error: 'Missing meta or artworks' });
    }

    // Find images that were removed so we can clean up files
    try {
      const oldData = JSON.parse(fs.readFileSync(DATA_FILE, 'utf-8'));
      const oldUrls = new Set(oldData.artworks.map(a => a.imageUrl).filter(u => u?.startsWith('/artworks/')));
      const newUrls = new Set(artworks.map(a => a.imageUrl).filter(u => u?.startsWith('/artworks/')));
      
      for (const url of oldUrls) {
        if (!newUrls.has(url)) {
          const filePath = path.join(__dirname, 'public', url);
          if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
            console.log(`🗑️  Deleted unused image: ${url}`);
          }
        }
      }
    } catch (e) { /* first save, no old data */ }

    fs.writeFileSync(DATA_FILE, JSON.stringify({ meta, artworks }, null, 2), 'utf-8');
    console.log(`✅ Saved data.json (${artworks.length} artworks)`);
    res.json({ ok: true });
  } catch (err) {
    console.error('Save error:', err);
    res.status(500).json({ error: 'Failed to save' });
  }
});

// ─── POST /api/upload ───────────────────────────────────
// Accepts a base64 image, saves it as a file, returns the URL
app.post('/api/upload', (req, res) => {
  try {
    const { base64, filename } = req.body;
    if (!base64) {
      return res.status(400).json({ error: 'No image data provided' });
    }

    // Parse the base64 data URI
    const match = base64.match(/^data:image\/(\w+);base64,(.+)$/);
    if (!match) {
      return res.status(400).json({ error: 'Invalid base64 image format' });
    }

    const ext = match[1] === 'jpeg' ? 'jpg' : match[1];
    const buffer = Buffer.from(match[2], 'base64');
    
    // Generate a clean filename
    const slug = (filename || 'artwork')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 40);
    const hash = crypto.randomBytes(4).toString('hex');
    const finalName = `${slug}-${hash}.${ext}`;
    const filePath = path.join(ARTWORKS_DIR, finalName);

    fs.writeFileSync(filePath, buffer);
    const url = `/artworks/${finalName}`;
    console.log(`📸 Uploaded: ${url} (${(buffer.length / 1024).toFixed(1)} KB)`);
    
    res.json({ url });
  } catch (err) {
    console.error('Upload error:', err);
    res.status(500).json({ error: 'Failed to upload' });
  }
});

// Start
app.listen(PORT, () => {
  console.log('');
  console.log('  ┌──────────────────────────────────────────┐');
  console.log('  │                                          │');
  console.log(`  │   🎨 Admin API running on port ${PORT}        │`);
  console.log('  │                                          │');
  console.log('  │   Open your browser to:                  │');
  console.log('  │   http://localhost:5173/#admin            │');
  console.log('  │                                          │');
  console.log('  │   When done editing, push to GitHub:     │');
  console.log('  │   git add . && git commit && git push    │');
  console.log('  │                                          │');
  console.log('  └──────────────────────────────────────────┘');
  console.log('');
});
