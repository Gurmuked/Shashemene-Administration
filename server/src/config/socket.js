const { Server } = require('socket.io');
const env = require('./env');
const { verifyAccessToken } = require('../services/tokenService');
const { User } = require('../models');

const IO_GLOBAL_KEY = '__sscrcmsSocketIoInstance';

function parseCookieHeader(cookieHeader = '') {
  const result = {};
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx > 0) {
      const key = part.slice(0, idx).trim();
      const val = part.slice(idx + 1).trim();
      result[key] = decodeURIComponent(val);
    }
  }
  return result;
}

function getSocketServer() {
  return globalThis[IO_GLOBAL_KEY] || null;
}

function initSocketServer(httpServer) {
  const io = new Server(httpServer, {
    cors: {
      origin: env.CLIENT_URL,
      credentials: true,
    },
  });

  io.use(async (socket, next) => {
    try {
      const cookies = parseCookieHeader(socket.handshake.headers?.cookie || '');
      const token =
        cookies.accessToken || socket.handshake.auth?.token || null;
      if (!token) {
        return next(new Error('Authentication required.'));
      }

      const decoded = verifyAccessToken(token);
      const user = await User.findById(decoded.sub).select('_id role isActive');
      if (!user || !user.isActive) {
        return next(new Error('Account unavailable.'));
      }

      socket.userId = String(user._id);
      socket.userRole = user.role;
      return next();
    } catch {
      return next(new Error('Invalid session token.'));
    }
  });

  io.on('connection', (socket) => {
    socket.join(`user:${socket.userId}`);
  });

  globalThis[IO_GLOBAL_KEY] = io;
  return io;
}

async function closeSocketServer() {
  const io = getSocketServer();
  if (io) {
    await new Promise((resolve) => io.close(() => resolve()));
    globalThis[IO_GLOBAL_KEY] = null;
  }
}

function emitNotificationToUser(userId, notification) {
  const io = getSocketServer();
  if (!io || !userId) return;
  io.to(`user:${String(userId)}`).emit('notification:new', notification);
}

module.exports = {
  initSocketServer,
  getSocketServer,
  closeSocketServer,
  emitNotificationToUser,
};
