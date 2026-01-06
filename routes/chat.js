const { v4: uuidv4 } = require('uuid');
const db = require('../db');

function initSocket(io) {
  io.on('connection', socket => {
    socket.on('join', ({ userId }) => {
      socket.userId = userId;
      socket.join(userId);
    });

    socket.on('message', msg => {
      // msg: { fromId, toId, listingId, text }
      const data = db.read();
      const m = Object.assign({ id: uuidv4(), createdAt: Date.now() }, msg);
      // simple prevention: remove phone-like sequences
      m.text = m.text.replace(/\+?\d[\d\s\-]{6,}/g, '[contact hidden]');
      data.messages.push(m);
      db.write(data);
      io.to(msg.toId).emit('message', m);
      io.to(msg.fromId).emit('message', m);
    });
  });
}

module.exports = { initSocket };
