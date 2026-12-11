// src/instrument.ts
import * as Sentry from '@sentry/node'

if (!process.env.SENTRY_DSN && !process.env.SENTRY_SPOTLIGHT) console.warn('Sentry has nowhere to send events. Run under sentry local run, or set SENTRY_DSN.')

Sentry.init({
  dsn: process.env.SENTRY_DSN,
  environment: process.env.NODE_ENV ?? 'development',
  release: process.env.SENTRY_RELEASE,
  // Keep prompts, generated text, and request bodies out of events and spans.
  dataCollection: { genAI: { inputs: false, outputs: false }, httpBodies: [], userInfo: false },
  // Drop health checks and sample the rest at a rate you set per environment.
  tracesSampler: ({ attributes }) => (attributes?.['url.path'] === '/health' ? 0 : Number(process.env.SENTRY_TRACES_SAMPLE_RATE ?? 1)),
  // Tool errors can carry user data. Replace the message and keep the stack and tags.
  beforeSend(event) {
    if (event.tags?.['gen_ai.tool.name']) {
      for (const value of event.exception?.values ?? []) value.value = '[scrubbed]'
    }
    return event
  },
})
