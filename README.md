# 2Ket — MVP Backend (local)

This is a minimal MVP backend for 2Ket (Kampala second-hand marketplace).

Quick start:

1. Install dependencies

```bash
cd c:/Users/HP/Desktop/net/2ket-backend
npm install
```

2. Run dev server

```bash
npm run dev
```

The server runs on port 4000. Open `http://localhost:4000/public/index.html`.

Notes:
- This MVP uses a simple JSON file (`data.json`) as the datastore.
- Escrow flow is manual for MVP: admin must release funds via API.
- Payment integration (Mobile Money, cards) and more robust DB should be added for production.

Environment variables for payment provider (optional - Flutterwave example):

```bash
FLW_SECRET="your_flutterwave_secret_key"
FLW_BASE="https://api.flutterwave.com"
FLW_REDIRECT="https://yourdomain.com/payment-return"
```

When configured, the escrow flow (`/api/escrow/start`) will initialize a payment with the provider and return a `paymentLink` to redirect the buyer to complete payment. A webhook endpoint is available at `/api/payments/webhook` to receive provider notifications and mark escrows as `paid`.

For production: use HTTPS, secure env vars, and replace `data.json` with a real database.
