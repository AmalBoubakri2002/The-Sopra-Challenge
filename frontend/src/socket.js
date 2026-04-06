import { io } from "socket.io-client";
import { API_URL } from './config';

export const socket = io(API_URL, {
  autoConnect: true,
  transports: ["websocket", "polling"], //  ajout polling comme fallback
  upgrade: true
});
