const logger = require('../utils/logger');

const connectedUsers = new Map(); // userId → socketId

const socketHandler = (io) => {
  io.on('connection', (socket) => {
    logger.info(`Socket connected: ${socket.id}`);

    // Register user
    socket.on('register', ({ userId, role }) => {
      connectedUsers.set(userId, socket.id);
      socket.join(`role:${role}`);
      socket.join(`user:${userId}`);
      logger.info(`User ${userId} registered on socket ${socket.id}`);
    });

    // Join a city room for area-specific broadcasts
    socket.on('join:city', (city) => {
      socket.join(`city:${city}`);
    });

    socket.on('disconnect', () => {
      for (const [userId, sid] of connectedUsers.entries()) {
        if (sid === socket.id) { connectedUsers.delete(userId); break; }
      }
      logger.info(`Socket disconnected: ${socket.id}`);
    });
  });
};

/**
 * Emit new critical need alert to all coordinators in a city
 */
const emitCriticalNeedAlert = (io, need) => {
  io.to(`city:${need.location.city}`).emit('critical:need', {
    needId: need._id,
    title: need.title,
    area: need.location.area,
    urgency: need.urgency,
    timestamp: new Date()
  });
};

/**
 * Notify a specific volunteer of a new match suggestion
 */
const emitMatchSuggestion = (io, volunteerId, match) => {
  io.to(`user:${volunteerId}`).emit('match:suggested', {
    matchId: match._id,
    needTitle: match.need?.title,
    matchScore: match.matchScore,
    timestamp: new Date()
  });
};

/**
 * Broadcast dashboard stats update to all coordinators
 */
const emitStatsUpdate = (io, stats) => {
  io.to('role:coordinator').emit('dashboard:update', stats);
};

module.exports = socketHandler;
module.exports.emitCriticalNeedAlert = emitCriticalNeedAlert;
module.exports.emitMatchSuggestion = emitMatchSuggestion;
module.exports.emitStatsUpdate = emitStatsUpdate;
