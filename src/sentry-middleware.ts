// src/sentry-middleware.ts
import * as Sentry from '@sentry/node'
import type { ChatMiddleware } from '@tanstack/ai'

type Span = ReturnType<typeof Sentry.startInactiveSpan>

function markError(span: Span | undefined, error: unknown) {
  span?.setStatus({ code: 2, message: 'internal_error' })
  span?.setAttribute('error.type', error instanceof Error ? error.name : 'Error')
}

export function sentryMiddleware(agentName: string): ChatMiddleware {
  const parentSpan = Sentry.getActiveSpan()
  let agent: Span | undefined
  let model: Span | undefined
  const tools = new Map<string, Span>()

  const inSpan = (span: Span | undefined, callback: () => void) =>
    span ? Sentry.withActiveSpan(span, callback) : callback()
  const endModel = () => {
    model?.end()
    model = undefined
  }
  const finish = (interrupted = false) => {
    if (interrupted) {
      model?.setStatus({ code: 2, message: 'cancelled' })
      tools.forEach((span) => span.setStatus({ code: 2, message: 'cancelled' }))
    }
    endModel()
    tools.forEach((span) => span.end())
    tools.clear()
    agent?.end()
  }

  return {
    name: 'sentry',
    onStart(ctx) {
      agent = Sentry.startInactiveSpan({
        name: `invoke_agent ${agentName}`,
        op: 'gen_ai.invoke_agent',
        parentSpan,
        attributes: {
          'gen_ai.operation.name': 'invoke_agent',
          'gen_ai.agent.name': agentName,
          'gen_ai.conversation.id': ctx.threadId,
          'tanstack_ai.request_id': ctx.requestId,
        },
      })
    },
    onConfig(ctx) {
      // Also covers retries and the separate structured-output finalization call.
      if (ctx.phase !== 'beforeModel' && ctx.phase !== 'structuredOutput') return
      endModel()
      model = Sentry.startInactiveSpan({
        name: `chat ${ctx.model}`,
        op: 'gen_ai.chat',
        parentSpan: agent,
        attributes: {
          'gen_ai.operation.name': 'chat',
          'gen_ai.provider.name': ctx.provider,
          'gen_ai.request.model': ctx.model,
          'gen_ai.agent.name': agentName,
          'gen_ai.conversation.id': ctx.threadId,
          'gen_ai.response.streaming': ctx.streaming,
        },
      })
    },
    onChunk(_ctx, chunk) {
      if (chunk.type === 'RUN_ERROR') markError(model, new Error(chunk.message))
      if (chunk.type !== 'RUN_FINISHED' || !model) return
      const metadata = chunk.metadata?.tanstack
      const responseModel = chunk.model ?? metadata?.model
      const responseId = chunk.responseId ?? metadata?.responseId
      const reason = chunk.finishReason ?? metadata?.finishReason
      if (responseModel) model.setAttribute('gen_ai.response.model', responseModel)
      if (responseId) model.setAttribute('gen_ai.response.id', responseId)
      if (reason) model.setAttribute('gen_ai.response.finish_reasons', JSON.stringify([reason]))
    },
    onModelError(_ctx, error) {
      // A retrying middleware may recover. Mark the attempt, not the entire run.
      markError(model, new Error(error.message))
    },
    onUsage(_ctx, usage) {
      model?.setAttributes({
        'gen_ai.usage.input_tokens': usage.promptTokens,
        'gen_ai.usage.output_tokens': usage.completionTokens,
        'gen_ai.usage.total_tokens': usage.totalTokens,
        'gen_ai.usage.cache_read.input_tokens': usage.promptTokensDetails?.cachedTokens,
        'gen_ai.usage.cache_creation.input_tokens': usage.promptTokensDetails?.cacheWriteTokens,
        'gen_ai.usage.reasoning.output_tokens': usage.completionTokensDetails?.reasoningTokens,
      })
      endModel()
    },
    onBeforeToolCall(_ctx, call) {
      // Even without usage, model latency must stop before tool execution starts.
      endModel()
      tools.set(call.toolCallId, Sentry.startInactiveSpan({
        name: `execute_tool ${call.toolName}`,
        op: 'gen_ai.execute_tool',
        parentSpan: agent,
        attributes: {
          'gen_ai.operation.name': 'execute_tool',
          'gen_ai.tool.name': call.toolName,
          'gen_ai.tool.call.id': call.toolCallId,
          'gen_ai.agent.name': agentName,
        },
      }))
    },
    onAfterToolCall(_ctx, info) {
      const span = tools.get(info.toolCallId)
      tools.delete(info.toolCallId)
      // A tool can fail validation before onBeforeToolCall, or be skipped.
      inSpan(span ?? agent, () => {
        if (!info.ok) {
          markError(span, info.error)
          Sentry.captureException(info.error ?? new Error(`Tool ${info.toolName} failed`), {
            tags: { 'gen_ai.tool.name': info.toolName },
          })
        }
        Sentry.logger.info('Tool execution completed', {
          'gen_ai.tool.name': info.toolName,
          'tool.ok': info.ok,
          'tool.duration_ms': info.duration,
        })
      })
      span?.end()
    },
    onFinish(_ctx, info) {
      inSpan(agent, () => Sentry.logger.info('Agent run completed', {
        'gen_ai.agent.name': agentName,
        'agent.finish_reason': info.finishReason ?? 'unknown',
        'agent.duration_ms': info.duration,
      }))
      finish()
    },
    onAbort(_ctx, info) {
      // A disconnect alone doesn't establish that the user clicked Stop.
      agent?.setStatus({ code: 2, message: 'cancelled' })
      inSpan(agent, () => Sentry.logger.info('Agent run aborted', {
        'gen_ai.agent.name': agentName,
        'agent.explicit_cancel': info.cancelRequested === true,
        'agent.duration_ms': info.duration,
      }))
      finish(true)
    },
    onError(_ctx, info) {
      markError(model, info.error)
      markError(agent, info.error)
      inSpan(model ?? agent, () => Sentry.captureException(info.error))
      finish()
    },
  }
}
