const express = require('express');
const http = require('http');
const cors = require('cors');
const { Server } = require('socket.io');
const authRoutes = require('./routes/auth');
const listingRoutes = require('./routes/listings');
const escrowRoutes = require('./routes/escrow');
const adminRoutes = require('./routes/admin');
const { initSocket } = require('./routes/chat');

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });

app.use(cors());
app.use(express.json({ limit: '5mb' }));
app.use('/public', express.static('public'));

app.use('/api/auth', authRoutes);
app.use('/api/listings', listingRoutes);
app.use('/api/escrow', escrowRoutes);
app.use('/api/admin', adminRoutes);
const paymentsRoutesImport = require('./routes/payments');
app.use('/api/payments', paymentsRoutesImport.router || paymentsRoutesImport);

initSocket(io);

const PORT = process.env.PORT || 4000;
server.listen(PORT, () => console.log('2Ket backend running on', PORT));
