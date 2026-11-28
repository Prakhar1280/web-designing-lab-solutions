import { useEffect, useMemo, useState } from 'react';

const LANGUAGES = ['All', 'JavaScript', 'Python', 'HTML/CSS', 'SQL', 'Bash'];
const emptyForm = { title: '', language: 'JavaScript', code: '', tags: '' };

export default function App() {
  const [snippets, setSnippets] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [filterLang, setFilterLang] = useState('All');
  const [search, setSearch] = useState('');
  const [storageMode, setStorageMode] = useState('Connecting...');
  const [copiedId, setCopiedId] = useState(null);

  async function loadAll() {
    const [healthRes, snipRes] = await Promise.all([
      fetch('/api/health'),
      fetch('/api/snippets')
    ]);
    const health = await healthRes.json();
    const list = await snipRes.json();
    setStorageMode(health.storageMode || 'Online');
    setSnippets(Array.isArray(list) ? list : []);
  }

  useEffect(() => {
    loadAll().catch(() => setStorageMode('Offline'));
  }, []);

  const visibleSnippets = useMemo(() => {
    return snippets.filter((s) => {
      const matchLang = filterLang === 'All' || s.language === filterLang;
      const q = search.trim().toLowerCase();
      const matchSearch =
        !q ||
        s.title.toLowerCase().includes(q) ||
        (s.tags || []).some((t) => t.toLowerCase().includes(q));
      return matchLang && matchSearch;
    });
  }, [snippets, filterLang, search]);

  async function handleSubmit(e) {
    e.preventDefault();
    const url = editingId ? `/api/snippets/${editingId}` : '/api/snippets';
    const method = editingId ? 'PUT' : 'POST';
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form)
    });
    if (res.ok) {
      setForm(emptyForm);
      setEditingId(null);
      loadAll();
    }
  }

  function startEdit(s) {
    setEditingId(s._id);
    setForm({
      title: s.title,
      language: s.language,
      code: s.code,
      tags: (s.tags || []).join(', ')
    });
  }

  async function handleDelete(id) {
    await fetch(`/api/snippets/${id}`, { method: 'DELETE' });
    loadAll();
  }

  function copyCode(id, code) {
    navigator.clipboard.writeText(code);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1400);
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <div>
          <span className="pill">EXPERIMENT 12 · MERN SNIPPET MANAGER</span>
          <h1>VioletVault <span className="accent">Snippets</span></h1>
        </div>
        <span className="status-pill">{storageMode}</span>
      </header>

      <section className="layout">
        <form className="card form-card" onSubmit={handleSubmit}>
          <h2>{editingId ? 'Edit Snippet' : 'New Snippet'}</h2>
          <input
            placeholder="Snippet title"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            required
          />
          <select
            value={form.language}
            onChange={(e) => setForm({ ...form, language: e.target.value })}
          >
            {LANGUAGES.filter((l) => l !== 'All').map((lang) => (
              <option key={lang} value={lang}>{lang}</option>
            ))}
          </select>
          <input
            placeholder="Tags (comma-separated, e.g. react, hooks)"
            value={form.tags}
            onChange={(e) => setForm({ ...form, tags: e.target.value })}
          />
          <textarea
            rows={7}
            placeholder="Paste your code snippet here..."
            value={form.code}
            onChange={(e) => setForm({ ...form, code: e.target.value })}
            required
          />
          <div className="form-actions">
            <button type="submit" className="btn-primary">
              {editingId ? 'Update Snippet' : 'Save Snippet'}
            </button>
            {editingId && (
              <button
                type="button"
                className="btn-ghost"
                onClick={() => {
                  setEditingId(null);
                  setForm(emptyForm);
                }}
              >
                Cancel
              </button>
            )}
          </div>
        </form>

        <section className="list-col">
          <div className="toolbar">
            <input
              placeholder="Search by title or tag..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <div className="lang-filters">
              {LANGUAGES.map((lang) => (
                <button
                  key={lang}
                  type="button"
                  className={filterLang === lang ? 'chip active' : 'chip'}
                  onClick={() => setFilterLang(lang)}
                >
                  {lang}
                </button>
              ))}
            </div>
          </div>

          <div className="snippets-grid">
            {visibleSnippets.map((s) => (
              <article key={s._id} className="card snippet-card">
                <div className="snippet-head">
                  <div>
                    <span className="lang-tag">{s.language}</span>
                    <h3>{s.title}</h3>
                  </div>
                  <div className="card-btns">
                    <button type="button" className="btn-ghost" onClick={() => copyCode(s._id, s.code)}>
                      {copiedId === s._id ? 'Copied!' : 'Copy'}
                    </button>
                    <button type="button" className="btn-ghost" onClick={() => startEdit(s)}>Edit</button>
                    <button type="button" className="btn-danger" onClick={() => handleDelete(s._id)}>Delete</button>
                  </div>
                </div>
                <pre><code>{s.code}</code></pre>
                {s.tags?.length > 0 && (
                  <div className="tags-row">
                    {s.tags.map((t) => <span key={t} className="tag-item">#{t}</span>)}
                  </div>
                )}
              </article>
            ))}
          </div>
        </section>
      </section>
    </main>
  );
}
