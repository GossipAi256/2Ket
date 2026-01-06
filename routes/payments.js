const express = require('express');
const axios = require('axios');
const db = require('../db');
const { requireAuth } = require('../middleware/authMiddleware');

const router = express.Router();

const FLW_SECRET = process.env.FLW_SECRET || process.env.FLW_PRIVATE_KEY || '';
const FLW_BASE = process.env.FLW_BASE || 'https://api.flutterwave.com';

async function initializePayment({ escrow, buyer }) {
  if (!FLW_SECRET) return { error: 'no_provider_configured' };
  const tx_ref = `2ket-${escrow.id}`;
  const payload = {
    tx_ref,
    amount: escrow.amount + escrow.commission,
    currency: 'UGX',
    redirect_url: process.env.FLW_REDIRECT || 'https://example.com/payment-return',
    customer: { email: buyer.email || 'unknown@2ket.local', phonenumber: buyer.phone || '', name: buyer.name || 'Buyer' },
    meta: { escrowId: escrow.id, listingId: escrow.listingId }
  };
  try {
    const res = await axios.post(`${FLW_BASE}/v3/payments`, payload, { headers: { Authorization: `Bearer ${FLW_SECRET}` } });
    const d = res.data && res.data.data ? res.data.data : {};
    // Try several potential link fields depending on provider
    const paymentLink = d.link || (d.authorization && d.authorization.redirect) || d.authorization?.authorization_url || d.checkout_url || d.redirect_url;
    return { paymentLink, raw: d };
  } catch (err) {
    return { error: err.message, rawError: err.response ? err.response.data : null };
  }
}

// Webhook endpoint for payment provider to notify of success
router.post('/webhook', async (req, res) => {
  const payload = req.body || {};
  // Provider-specific: prefer fields data.status / event or status
  const status = payload?.data?.status || payload?.status || payload.event;
  const tx_ref = payload?.data?.tx_ref || payload?.tx_ref || (payload?.data && payload.data.meta && payload.data.meta.escrowId ? `2ket-${payload.data.meta.escrowId}` : null);

  if (!tx_ref) return res.status(400).json({ error: 'missing_tx_ref' });

  // Extract escrow id
  const match = String(tx_ref).match(/2ket-(.+)/);
  const escrowId = match ? match[1] : null;
  const data = db.read();
  const escrow = data.escrows.find(e => e.id === escrowId);
  if (!escrow) return res.status(404).json({ error: 'escrow_not_found' });

  if (String(status).toLowerCase() === 'successful' || String(status).toLowerCase() === 'completed') {
    escrow.status = 'paid';
    db.write(data);
    return res.json({ ok: true });
  }

  // other statuses: failed, pending
  escrow.status = String(status).toLowerCase();
  db.write(data);
  res.json({ ok: true, status: escrow.status });
});

module.exports = { router, initializePayment };
