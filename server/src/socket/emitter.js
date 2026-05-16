// Helpers
import { getIO } from './io.js'

const projectRoom = (projectId) => `project:${projectId}`

// Emit an event to everyone in a project room.
// Safe to call even if no one is connected because io just broadcasts to zero sockets.
export const emitToProject = (projectId, event, payload) => {
  try {
    getIO().to(projectRoom(projectId)).emit(event, payload)
  } catch (err) {
    // Don't let a socket error crash an HTTP request
    console.error('emitToProject failed:', err.message)
  }
}