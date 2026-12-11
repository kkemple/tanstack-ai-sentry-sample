// src/server.ts
import * as Sentry from '@sentry/node'
import { Hono } from 'hono'
import { serve } from '@hono/node-server'
import { cors } from 'hono/cors'
import { POST } from './chat.js'

if (!process.env.OPENROUTER_API_KEY) throw new Error('Set OPENROUTER_API_KEY in .env')

const app = new Hono()
app.use(Sentry.honoMiddleware(app))
app.use('/api/*', cors({ origin: 'http://localhost:5173', allowHeaders: ['content-type', 'sentry-trace', 'baggage'] }))
app.post('/api/chat', (context) => POST(context.req.raw))
app.get('/health', (context) => context.text('ok'))

const server = serve({ fetch: app.fetch, hostname: '127.0.0.1', port: Number(process.env.PORT ?? 3000) }, (info) => {
  console.log(`Listening on http://127.0.0.1:${info.port}`)
})
process.once('SIGINT', async () => { server.close(); await Sentry.close(2000) })
process.once('SIGTERM', async () => { server.close(); await Sentry.close(2000) })
