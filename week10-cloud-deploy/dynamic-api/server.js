const express = require('express');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 5001;

app.use(cors());
app.use(express.json());

const endingsLog = [];

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'week10-dynamic-api', uptimeSeconds: Math.round(process.uptime()) });
});

app.get('/api/endings', (_req, res) => {
  const counts = endingsLog.reduce((acc, item) => {
    acc[item.ending] = (acc[item.ending] || 0) + 1;
    return acc;
  }, {});
  res.json({ totalRuns: endingsLog.length, counts, recent: endingsLog.slice(-10) });
});

app.post('/api/endings', (req, res) => {
  const { ending, attitude } = req.body || {};
  if (!ending) return res.status(400).json({ error: 'ending is required.' });
  endingsLog.push({ ending, attitude: Number(attitude) || 0, recordedAt: new Date().toISOString() });
  res.status(201).json({ message: 'Ending recorded.', totalRuns: endingsLog.length });
});

app.listen(PORT, () => {
  console.log(`Experiment 10 dynamic API listening on http://localhost:${PORT}`);
});
