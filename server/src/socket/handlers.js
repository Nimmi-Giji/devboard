import prisma from '../config/db.js'
import * as events from './events.js'

// roomName : all sockets in the same room get messages broadcast to it
const projectRoom = (projectId) => `project:${projectId}`

export const registerHandlers = (io) => {
  // socket.user is already set
  io.on('connection', (socket) => {
    const { userId } = socket.user
    console.log(`Socket connected: ${socket.id} (user: ${userId})`)

    // Client calls this when they open a project board
    socket.on(events.JOIN_PROJECT, async (projectId, callback) => {
      try {
        // Verify the user is actually a member of this project
        const membership = await prisma.projectMember.findUnique({
          where: { projectId_userId: { projectId, userId } },
          include: { user: { select: { id: true, name: true, avatarUrl: true } } },
        })

        if (!membership) {
          // callback is an acknowledgement 
          return callback?.({ error: 'Not a member of this project' })
        }

        // Join the Socket.IO room
        socket.join(projectRoom(projectId))

        // Track which projects this socket is in (for disconnect cleanup)
        socket.projectIds = socket.projectIds ?? new Set()
        socket.projectIds.add(projectId)

        // Tell everyone else in the room this user is now online
        socket.to(projectRoom(projectId)).emit(events.USER_ONLINE, {
          userId:    membership.user.id,
          name:      membership.user.name,
          avatarUrl: membership.user.avatarUrl,
          projectId,
        })

        // Acknowledge success to the connecting client
        callback?.({ success: true })
        console.log(`User ${userId} joined room: ${projectRoom(projectId)}`)
      } catch (err) {
        console.error('join:project error:', err)
        callback?.({ error: 'Failed to join project' })
      }
    })

    // Client calls this when they navigate away from a project
    socket.on(events.LEAVE_PROJECT, (projectId) => {
      socket.leave(projectRoom(projectId))
      socket.projectIds?.delete(projectId)

      socket.to(projectRoom(projectId)).emit(events.USER_OFFLINE, {
        userId,
        projectId,
      })
    })

    // Fires automatically when the WS connection drops
    socket.on('disconnect', (reason) => {
      console.log(`Socket disconnected: ${socket.id} (${reason})`)

      // Broadcast offline to all projects they were in
      socket.projectIds?.forEach((projectId) => {
        socket.to(projectRoom(projectId)).emit(events.USER_OFFLINE, {
          userId,
          projectId,
        })
      })
    })
  })
}