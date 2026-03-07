require('dotenv').config();
const http = require('http');
const { Server } = require('socket.io');
const app = require('./app');

const server = http.createServer(app);

// Socket.io for real-time messaging
const io = new Server(server, {
  cors: { origin: '*', methods: ['GET', 'POST'] },
});

// Track connected users
const connectedUsers = new Map();

io.on('connection', (socket) => {
  // User joins with their userId
  socket.on('join', (userId) => {
    connectedUsers.set(userId, socket.id);
    socket.userId = userId;
  });

  // Send message in real-time
  socket.on('send_message', (data) => {
    const { recipientId, message } = data;
    const recipientSocket = connectedUsers.get(recipientId);
    if (recipientSocket) {
      io.to(recipientSocket).emit('new_message', message);
    }
  });

  // Typing indicator
  socket.on('typing', (data) => {
    const { conversationId, recipientId } = data;
    const recipientSocket = connectedUsers.get(recipientId);
    if (recipientSocket) {
      io.to(recipientSocket).emit('user_typing', { conversationId, userId: socket.userId });
    }
  });

  socket.on('disconnect', () => {
    if (socket.userId) {
      connectedUsers.delete(socket.userId);
    }
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Diayko API running on port ${PORT}`);
});

module.exports = server;
