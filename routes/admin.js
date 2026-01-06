const express = require('express');
const db = require('../db');
const { requireAuth, requireRole } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(requireAuth);
router.use(requireRole('admin'));

router.get('/users', (req, res) => {
  const data = db.read();
  res.json({ users: data.users });
});

router.get('/escrows', (req, res) => {
  const data = db.read();
  res.json({ escrows: data.escrows });
});

router.post('/escrows/:id/release', (req, res) => {
  const data = db.read();
  const e = data.escrows.find(x => x.id === req.params.id);
  if (!e) return res.status(404).json({ error: 'not found' });
  if (e.status === 'released') return res.status(400).json({ error: 'already released' });
  e.status = 'released';
  const seller = data.users.find(u => u.id === e.sellerId);
  if (seller) seller.walletBalance = (seller.walletBalance || 0) + (e.amount - e.commission);
  data.listings = data.listings.map(l => l.id === e.listingId ? Object.assign(l, { status: 'sold' }) : l);
  db.write(data);
  res.json({ ok: true, releasedTo: seller ? seller.id : null });
});

router.post('/settings/commission', (req, res) => {
  const data = db.read();
  const { percent, minUGX } = req.body;
  if (percent != null) data.settings.commissionPercent = Number(percent);
  if (minUGX != null) data.settings.minFeeUGX = Number(minUGX);
  db.write(data);
  res.json({ settings: data.settings });
});

module.exports = router;
