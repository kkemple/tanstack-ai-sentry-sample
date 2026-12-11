// src/chat.ts
import * as Sentry from '@sentry/node'
import { chat, chatParamsFromRequest, maxIterations, toServerSentEventsResponse } from '@tanstack/ai'
import { openRouterText } from '@tanstack/ai-openrouter'
import { sentryMiddleware } from './sentry-middleware.js'
import { getProducts } from './tools.js'

export async function POST(request: Request) {
  let params
  try {
    params = await chatParamsFromRequest(request)
  } catch (error) {
    if (error instanceof Response) return error
    throw error
  }
  const { messages, threadId, runId } = params
  Sentry.setConversationId(threadId)
  const abortController = new AbortController()
  const stream = chat({
    adapter: openRouterText('openai/gpt-4o-mini'),
    messages,
    threadId,
    runId,
    abortController,
    tools: [getProducts],
    agentLoopStrategy: maxIterations(5),
    middleware: [sentryMiddleware('shop-assistant')],
  })
  return toServerSentEventsResponse(stream, { abortController })
}
