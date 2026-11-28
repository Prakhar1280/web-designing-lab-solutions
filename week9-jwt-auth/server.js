require('dotenv').config();
const path = require('path');
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const app = express();
const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || 'dev_purple_vault_secret_change_me';

app.use(cors());
app.use(express.json());
app.use(express.static(__dirname));

// Mongoose schema for MongoDB Atlas persistence
const userSchema = new mongoose.Schema(
  {
    username: { type: String, required: true, trim: true, minlength: 2 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true }
  },
  { timestamps: true }
);
const User = mongoose.models.User || mongoose.model('User', userSchema);

// In-memory fallback when MONGO_URI is not configured
const memoryUsers = new Map();
const revokedTokens = new Set();
let useMongo = false;

async function connectDatabase() {
  const uri = process.env.MONGO_URI;
  if (!uri || uri.includes('<db_username>') || uri.includes('<db_password>')) {
    console.log('MONGO_URI not configured; running with in-memory user store fallback.');
    return;
  }
  try {
    await mongoose.connect(uri);
    useMongo = true;
    console.log('Connected to MongoDB Atlas.');
  } catch (err) {
    console.error('MongoDB connection failed, falling back to in-memory store:', err.message);
  }
}

function signToken(user) {
  return jwt.sign(
    { sub: String(user.id || user._id), username: user.username, email: user.email },
    JWT_SECRET,
    { expiresIn: '1h' }
  );
}

function authenticateToken(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;

  if (!token) {
    return res.status(401).json({ error: 'Missing Authorization Bearer token.' });
  }
  if (revokedTokens.has(token)) {
    return res.status(401).json({ error: 'Token has been revoked (logged out).' });
  }

  try {
    req.user = jwt.verify(token, JWT_SECRET);
    req.token = token;
    next();
  } catch (err) {
    return res.status(403).json({ error: 'Invalid or expired JWT.' });
  }
}

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    storageMode: useMongo ? 'MongoDB Atlas' : 'In-Memory Fallback'
  });
});

app.post('/api/auth/register', async (req, res) => {
  try {
    const { username, email, password } = req.body || {};
    if (!username || !email || !password || password.length < 6) {
      return res.status(400).json({ error: 'Username, valid email, and password (6+ chars) are required.' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const passwordHash = await bcrypt.hash(password, 10);

    let created;
    if (useMongo) {
      const existing = await User.findOne({ email: normalizedEmail });
      if (existing) return res.status(409).json({ error: 'Email already registered.' });
      created = await User.create({ username: username.trim(), email: normalizedEmail, passwordHash });
    } else {
      if (memoryUsers.has(normalizedEmail)) {
        return res.status(409).json({ error: 'Email already registered.' });
      }
      created = {
        id: `mem_${Date.now()}`,
        username: username.trim(),
        email: normalizedEmail,
        passwordHash,
        createdAt: new Date().toISOString()
      };
      memoryUsers.set(normalizedEmail, created);
    }

    const token = signToken(created);
    res.status(201).json({
      message: 'User registered successfully.',
      token,
      user: { id: created.id || created._id, username: created.username, email: created.email }
    });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Registration failed.' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = useMongo
      ? await User.findOne({ email: normalizedEmail })
      : memoryUsers.get(normalizedEmail);

    if (!user) return res.status(401).json({ error: 'Invalid email or password.' });

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) return res.status(401).json({ error: 'Invalid email or password.' });

    const token = signToken(user);
    res.json({
      message: 'Login successful.',
      token,
      user: { id: user.id || user._id, username: user.username, email: user.email }
    });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Login failed.' });
  }
});

app.get('/api/auth/me', authenticateToken, (req, res) => {
  res.json({
    message: 'Protected route accessed.',
    user: {
      id: req.user.sub,
      username: req.user.username,
      email: req.user.email
    },
    tokenClaims: {
      iat: req.user.iat,
      exp: req.user.exp
    }
  });
});

app.post('/api/auth/logout', authenticateToken, (req, res) => {
  revokedTokens.add(req.token);
  res.json({ message: 'Logged out and token revoked.' });
});

app.get('/', (_req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

connectDatabase().then(() => {
  app.listen(PORT, () => {
    console.log(`Experiment 9 JWT Auth server running at http://localhost:${PORT}`);
  });
});
