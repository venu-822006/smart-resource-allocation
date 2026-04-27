import { io } from 'socket.io-client';

let socket = null;

export const connectSocket = (userId, role) => {
  if (socket?.connected) return socket;

  socket = io(process.env.REACT_APP_SOCKET_URL || 'http://localhost:5000', {
    transports: ['websocket'],
    auth: { token: localStorage.getItem('token') }
  });

  socket.on('connect', () => {
    console.log('Socket connected:', socket.id);
    socket.emit('register', { userId, role });
  });

  socket.on('disconnect', () => console.log('Socket disconnected'));
  return socket;
};

export const getSocket = () => socket;

export const disconnectSocket = () => {
  if (socket) { socket.disconnect(); socket = null; }
};

export const joinCityRoom = (city) => socket?.emit('join:city', city);
