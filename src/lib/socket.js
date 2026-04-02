import { io } from "socket.io-client";

let socket;

export const getSocket = () => {
  if (!socket) {
    socket = io({
      autoConnect: true,
    });
  }
  if (socket.disconnected) {
    socket.connect();
  }
  return socket;
};
