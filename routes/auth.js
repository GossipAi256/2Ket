const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const db = require('../db');

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'dev_secret_2ket';

function genToken(user) {
  return jwt.sign({ id: user.id, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
}

router.post('/signup', async (req, res) => {
  const { name, email, phone, password, role } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'email+password required' });
  const data = db.read();
  if (data.users.find(u => u.email === email)) return res.status(400).json({ error: 'email exists' });
  const hash = await bcrypt.hash(password, 10);
  const user = { id: uuidv4(), name, email, phone, passwordHash: hash, role: role || 'buyer', verifiedLevel: 0, walletBalance: 0, rating: 0, banned: false, createdAt: Date.now() };
  data.users.push(user);
  db.write(data);
  res.json({ token: genToken(user), user: { id: user.id, name: user.name, role: user.role, verifiedLevel: user.verifiedLevel } });
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  const data = db.read();
  const user = data.users.find(u => u.email === email);
  if (!user) return res.status(400).json({ error: 'invalid' });
  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) return res.status(400).json({ error: 'invalid' });
  res.json({ token: genToken(user), user: { id: user.id, name: user.name, role: user.role, verifiedLevel: user.verifiedLevel } });
});

module.exports = router;
