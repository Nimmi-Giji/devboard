// temp file delete
import { io } from 'socket.io-client'

// Paste a real access token from a login response here
const TOKEN = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiI0OTMyNmRlZi01Y2Q5LTQ0YmItOWQ1ZS03M2I3YzE4ZGQzZWIiLCJpYXQiOjE3Nzc5Njk0NDIsImV4cCI6MTc3Nzk3MDM0Mn0.z7guWYHZ74RsL4kqscI1QJ37wcBQPOXnyvc3aC7iDf8'
const PROJECT_ID = 'd1c865a5-c297-4fbe-8174-609516900a4f'

const socket = io('http://localhost:4000', {
  auth: { token: TOKEN },
})

socket.on('connect', () => {
  console.log('Connected:', socket.id)

  // Join the project room
  socket.emit('join:project', PROJECT_ID, (response) => {
    console.log('join:project ack:', response)
  })
})

socket.on('issue:created',   (data) => console.log('issue:created',   data.title))
socket.on('issue:updated',   (data) => console.log('issue:updated',   data.title, '→', data.status))
socket.on('issue:deleted',   (data) => console.log(' issue:deleted',   data.issueNumber))
socket.on('comment:added',   (data) => console.log(' comment:added',   data.body))
socket.on('comment:updated', (data) => console.log('comment:updated', data.body))
socket.on('comment:deleted', (data) => console.log('comment:deleted', data.id))
socket.on('member:joined',   (data) => console.log('member:joined',   data.user?.name))
socket.on('presence:online', (data) => console.log('online:',  data.name))
socket.on('presence:offline',(data) => console.log('offline:', data.userId))

socket.on('connect_error', (err) => console.error('Connect error:', err.message))
socket.on('disconnect', (reason) => console.log('Disconnected:', reason))