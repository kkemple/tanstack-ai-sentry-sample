
// src/chat.ts
import { chat, chatParamsFromRequest, maxIterations, toServerSentEventsResponse } from '@tanstack/ai'
import { openRouterText } from '@tanstack/ai-openrouter'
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
  const abortController = new AbortController()
  const stream = chat({
    adapter: openRouterText('openai/gpt-4o-mini'),
    messages,
    threadId,
    runId,
    abortController,
    tools: [getProducts],
    agentLoopStrategy: maxIterations(5),
  })
  return toServerSentEventsResponse(stream, { abortController })
}
