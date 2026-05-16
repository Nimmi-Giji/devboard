import { createAdapter } from '@socket.io/redis-adapter'
import { createClient }  from 'redis'

export const attachRedisAdapter = async (io) => {
  // one publishes, one subscribes - Redis pub/sub requirement
  const pubClient = createClient({ url: process.env.REDIS_URL })
  const subClient = pubClient.duplicate()

  await Promise.all([pubClient.connect(), subClient.connect()])

  io.adapter(createAdapter(pubClient, subClient))
  console.log('Socket.IO Redis adapter attached')
}