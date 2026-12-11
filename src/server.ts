
// src/server.ts
import { Hono } from 'hono'
import { serve } from '@hono/node-server'
import { POST } from './chat.js'

if (!process.env.OPENROUTER_API_KEY) throw new Error('Set OPENROUTER_API_KEY in .env')

const app = new Hono()
app.post('/api/chat', (context) => POST(context.req.raw))
app.get('/health', (context) => context.text('ok'))

serve({ fetch: app.fetch, hostname: '127.0.0.1', port: Number(process.env.PORT ?? 3000) }, (info) => {
  console.log(`Listening on http://127.0.0.1:${info.port}`)
})
