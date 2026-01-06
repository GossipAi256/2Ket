const express = require('express');
const { v4: uuidv4 } = require('uuid');
const db = require('../db');
const { requireAuth } = require('../middleware/authMiddleware');
const payments = require('./payments');

const router = express.Router();

// Buyer starts escrow and initializes payment with provider
router.post('/start', requireAuth, async (req, res) => {
  const { listingId, deliveryOption } = req.body;
  const data = db.read();
  const listing = data.listings.find(l => l.id === listingId && l.status === 'active');
  if (!listing) return res.status(400).json({ error: 'invalid listing' });
  if (listing.sellerId === req.user.id) return res.status(400).json({ error: 'cannot buy own listing' });
  const amount = Number(listing.price) || 0;
  const commission = Math.max(Math.round((data.settings.commissionPercent/100) * amount), data.settings.minFeeUGX);
  const escrow = { id: uuidv4(), listingId, buyerId: req.user.id, sellerId: listing.sellerId, amount, commission, deliveryOption, status: 'pending', createdAt: Date.now() };
  data.escrows.push(escrow);
  db.write(data);

  // Initialize payment with configured provider (e.g., Flutterwave)
  try {
    const buyer = data.users.find(u => u.id === req.user.id) || {};
    const init = await payments.initializePayment({ escrow, buyer });
    if (init.error) return res.json({ escrow, error: init.error, raw: init.raw });
    return res.json({ escrow, paymentLink: init.paymentLink, raw: init.raw });
  } catch (err) {
    return res.status(500).json({ error: 'payment_init_failed', detail: err.message });
  }
});

// Buyer confirms delivery -> release (but only admin can release in MVP)
router.post('/:id/confirm', requireAuth, (req, res) => {
  const data = db.read();
  const e = data.escrows.find(x => x.id === req.params.id && x.buyerId === req.user.id);
  if (!e) return res.status(404).json({ error: 'not found' });
  e.status = 'awaiting_admin_release';
  db.write(data);
  res.json({ ok: true, message: 'Delivery confirmed — admin will release funds' });
});

module.exports = router;
