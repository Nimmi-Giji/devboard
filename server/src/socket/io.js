import { Server } from 'socket.io'

let io = null

// Called once from index.js with the http server
export const initIO = (httpServer) => {
  io = new Server(httpServer, {
    cors: {
      origin:      process.env.CLIENT_URL,
      credentials: true,
    },
    // How long to wait before giving up on a reconnect (ms)
    pingTimeout:  60000,
    pingInterval: 25000,
  })
  return io
}

// Called from services to emit events throws if initIO wasn't called first
export const getIO = () => {
  if (!io) throw new Error('Socket.IO not initialized — call initIO first')
  return io
}