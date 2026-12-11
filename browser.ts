// browser.ts
// Optional: bundle into an existing browser app, before creating the chat client.
import * as Sentry from '@sentry/browser'

Sentry.init({
  dsn: 'YOUR_BROWSER_PROJECT_DSN',
  integrations: [Sentry.browserTracingIntegration(), Sentry.replayIntegration()],
  tracesSampleRate: 1.0,
  // Without this option, trace propagation defaults to same-origin requests.
  // This explicit target is for a browser app calling the local example API.
  tracePropagationTargets: [/^http:\/\/127\.0\.0\.1:3000\/api\//],
  // Development verification only. Lower these for production traffic.
  replaysSessionSampleRate: 1.0,
  replaysOnErrorSampleRate: 1.0,
})
