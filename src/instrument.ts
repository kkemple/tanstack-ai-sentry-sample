// src/instrument.ts
import * as Sentry from '@sentry/node'

if (!process.env.SENTRY_DSN && !process.env.SENTRY_SPOTLIGHT) console.warn('Sentry has nowhere to send events. Run under sentry local run, or set SENTRY_DSN.')

Sentry.init({
  dsn: process.env.SENTRY_DSN,
  environment: process.env.NODE_ENV ?? 'development',
  release: process.env.SENTRY_RELEASE,
  // Keep prompts, generated text, and request bodies out of events and spans.
  dataCollection: { genAI: { inputs: false, outputs: false }, httpBodies: [] },
  tracesSampleRate: 1.0, // Sample every run while verifying the setup.
})
