import { useEffect } from 'react'
import { useSocketContext } from '../contexts/SocketContext.jsx'

// Usage: useSocket('issue:updated', (data) => { ... })
export const useSocket = (event, handler) => {
  const { socket } = useSocketContext()

  useEffect(() => {
    if (!socket) return

    socket.on(event, handler)

    // Remove the listener when the component unmounts or event/handler changes
    return () => socket.off(event, handler)
  }, [socket, event, handler])
}