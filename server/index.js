import 'dotenv/config'
import http from 'http'
import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import morgan from 'morgan'
import cookieParser from 'cookie-parser'

import { errorHandler } from './src/middlewares/errorHandler.js' // check paths
import authRoutes from './src/routes/auth.routes.js'
import projectRoutes from './src/routes/project.routes.js'    
import memberRoutes  from './src/routes/member.routes.js'  
import issueRoutes from './src/routes/issue.routes.js'   
import commentRoutes from './src/routes/comment.routes.js'     
import attachmentRoutes from './src/routes/attachment.routes.js'

import { initIO }           from './src/socket/io.js'
import { socketAuth }       from './src/socket/socketAuth.js'
import { registerHandlers } from './src/socket/handlers.js'
import { attachRedisAdapter } from './src/socket/redisAdapter.js'

const app = express()
const PORT = process.env.PORT || 4000
const server = http.createServer(app)

// Security & utility middleware
app.use(helmet())
app.use(cors({
  origin: process.env.CLIENT_URL,
  credentials: true,   // important: allows cookies to be sent cross-origin
}))
app.use(morgan('dev'))
app.use(express.json())
app.use(cookieParser())

// Serve uploaded files as static so that /uploads/some-uuid.pdf will stream the file
app.use('/uploads', express.static('uploads'))                         

// Routes
app.use('/api/v1/auth', authRoutes)
app.use('/api/v1/projects', projectRoutes)                 
app.use('/api/v1/projects/:projectId/members',  memberRoutes)                  
app.use('/api/v1/projects/:projectId/issues',  issueRoutes)        
// Comments + attachments are nested under a specific issue number:          
app.use('/api/v1/projects/:projectId/issues/:issueNumber/comments', commentRoutes)
app.use('/api/v1/projects/:projectId/issues/:issueNumber/attachments', attachmentRoutes)
// Health check
app.get('/health', (req, res) => res.json({ status: 'ok' }))

// Central error handler - must be last
app.use(errorHandler)

// Socket.IO 
const io = initIO(server)           // pass the http server, not the express app

await attachRedisAdapter(io)        // hook up Redis pub/sub

io.use(socketAuth)                  // auth middleware that runs on every connection
registerHandlers(io)                // register all event handlers

// app.listen(PORT, () => {
//   console.log(`Server running on http://localhost:${PORT}`)
// })

server.listen(PORT, () => {
  console.log(`Server + WebSocket running on http://localhost:${PORT}`)
})