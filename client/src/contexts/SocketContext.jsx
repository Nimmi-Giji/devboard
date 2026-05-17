import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { io } from 'socket.io-client'
import { useAuth } from './AuthContext.jsx'

const SocketContext = createContext(null)

export const SocketProvider = ({ children }) => {
  const { user } = useAuth()
  const socketRef = useRef(null)
  const [connected, setConnected] = useState(false)

  useEffect(() => {
    // Only connect when user is logged in
    if (!user) {
      socketRef.current?.disconnect()
      socketRef.current = null
      setConnected(false)
      return
    }

    const token = localStorage.getItem('accessToken')

    socketRef.current = io( import.meta.env.VITE_SOCKET_URL ?? 'http://localhost:4000',{
      auth: { token },
      // Automatically try to reconnect with exponential backoff
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
    })

    socketRef.current.on('connect',    () => setConnected(true))
    socketRef.current.on('disconnect', () => setConnected(false))

    socketRef.current.on('connect_error', (err) => {
      console.error('Socket connect error:', err.message)
    })

    // Cleanup: disconnect when user logs out or component unmounts
    return () => {
      socketRef.current?.disconnect()
      socketRef.current = null
    }
  }, [user])   // re-runs when user changes (login/logout)

  return (
    <SocketContext.Provider value={{ socket: socketRef.current, connected }}>
      {children}
    </SocketContext.Provider>
  )
}

export const useSocketContext = () => useContext(SocketContext)