const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');

const app = express();
const PORT = process.env.PORT || 5002;

app.use(cors());
app.use(express.json());

const snippetSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    language: { type: String, required: true, trim: true },
    code: { type: String, required: true },
    tags: { type: [String], default: [] }
  },
  { timestamps: true }
);
const Snippet = mongoose.models.Snippet || mongoose.model('Snippet', snippetSchema);

let useMongo = false;
const memorySnippets = [
  {
    _id: 'seed_1',
    title: 'Express Health Route',
    language: 'JavaScript',
    code: "app.get('/api/health', (req, res) => res.json({ status: 'ok' }));",
    tags: ['express', 'api'],
    createdAt: new Date().toISOString()
  }
];

async function connectDB() {
  const uri = process.env.MONGO_URI;
  if (!uri || uri.includes('<db_username>') || uri.includes('<db_password>')) {
    console.log('MONGO_URI not configured; using in-memory snippet store.');
    return;
  }
  try {
    await mongoose.connect(uri);
    useMongo = true;
    console.log('Connected to MongoDB Atlas.');
  } catch (err) {
    console.error('MongoDB connection failed, using in-memory fallback:', err.message);
  }
}

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', storageMode: useMongo ? 'MongoDB Atlas' : 'In-Memory Fallback' });
});

app.get('/api/snippets', async (_req, res) => {
  if (useMongo) {
    const items = await Snippet.find().sort({ createdAt: -1 });
    return res.json(items);
  }
  res.json([...memorySnippets].reverse());
});

app.post('/api/snippets', async (req, res) => {
  const { title, language, code, tags } = req.body || {};
  if (!title || !language || !code) {
    return res.status(400).json({ error: 'title, language, and code are required.' });
  }
  const cleanTags = Array.isArray(tags)
    ? tags
    : String(tags || '').split(',').map((t) => t.trim()).filter(Boolean);

  if (useMongo) {
    const created = await Snippet.create({ title, language, code, tags: cleanTags });
    return res.status(201).json(created);
  }
  const item = {
    _id: `mem_${Date.now()}`,
    title,
    language,
    code,
    tags: cleanTags,
    createdAt: new Date().toISOString()
  };
  memorySnippets.push(item);
  res.status(201).json(item);
});

app.put('/api/snippets/:id', async (req, res) => {
  const { id } = req.params;
  const { title, language, code, tags } = req.body || {};
  const cleanTags = Array.isArray(tags)
    ? tags
    : String(tags || '').split(',').map((t) => t.trim()).filter(Boolean);

  if (useMongo) {
    const updated = await Snippet.findByIdAndUpdate(
      id,
      { title, language, code, tags: cleanTags },
      { new: true, runValidators: true }
    );
    if (!updated) return res.status(404).json({ error: 'Snippet not found.' });
    return res.json(updated);
  }

  const idx = memorySnippets.findIndex((s) => s._id === id);
  if (idx === -1) return res.status(404).json({ error: 'Snippet not found.' });
  memorySnippets[idx] = { ...memorySnippets[idx], title, language, code, tags: cleanTags };
  res.json(memorySnippets[idx]);
});

app.delete('/api/snippets/:id', async (req, res) => {
  const { id } = req.params;
  if (useMongo) {
    const deleted = await Snippet.findByIdAndDelete(id);
    if (!deleted) return res.status(404).json({ error: 'Snippet not found.' });
    return res.json({ message: 'Snippet deleted.' });
  }
  const idx = memorySnippets.findIndex((s) => s._id === id);
  if (idx === -1) return res.status(404).json({ error: 'Snippet not found.' });
  memorySnippets.splice(idx, 1);
  res.json({ message: 'Snippet deleted.' });
});

// Serve built React client in production
const clientDist = path.resolve(__dirname, '../client/dist');
app.use(express.static(clientDist));
app.get('/{*splat}', (_req, res) => {
  res.sendFile(path.join(clientDist, 'index.html'));
});

connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`Experiment 12 MERN server running at http://localhost:${PORT}`);
  });
});
