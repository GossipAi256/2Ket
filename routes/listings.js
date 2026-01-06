const express = require('express');
const { v4: uuidv4 } = require('uuid');
const db = require('../db');
const { requireAuth, requireRole } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/', (req, res) => {
  const q = req.query || {};
  const data = db.read();
  let items = data.listings.filter(l => l.status === 'active');
  if (q.category) items = items.filter(i => i.category === q.category);
  if (q.city) items = items.filter(i => i.city === q.city);
  if (q.verified === '1') items = items.filter(i => { const u = data.users.find(x=>x.id===i.sellerId); return u && u.verifiedLevel>0; });
  res.json({ items });
});

router.post('/', requireAuth, (req, res) => {
  const { title, description, price, category, city, condition, images } = req.body;
  const data = db.read();
  const listing = { id: uuidv4(), title, description, price: Number(price)||0, category, city, condition, images: images||[], sellerId: req.user.id, views: 0, status: 'active', createdAt: Date.now() };
  data.listings.push(listing);
  db.write(data);
  res.json({ listing });
});

router.get('/:id', (req, res) => {
  const data = db.read();
  const item = data.listings.find(l => l.id === req.params.id);
  if (!item) return res.status(404).json({ error: 'not found' });
  item.views = (item.views||0) + 1;
  db.write(data);
  const seller = data.users.find(u => u.id === item.sellerId);
  res.json({ item, seller: { id: seller.id, name: seller.name, rating: seller.rating, verifiedLevel: seller.verifiedLevel } });
});

router.delete('/:id', requireAuth, (req, res) => {
  const data = db.read();
  const idx = data.listings.findIndex(l => l.id === req.params.id && l.sellerId === req.user.id);
  if (idx < 0) return res.status(404).json({ error: 'not found' });
  data.listings.splice(idx,1);
  db.write(data);
  res.json({ ok: true });
});

module.exports = router;
