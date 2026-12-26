import { Hono } from 'hono'
import { requestSchema } from '../src/features/company-research/contract'
import { readJson, Failure } from './bounds'
import { greenhouse } from './greenhouse'
import { protect, type Bindings } from './security'
import type { Provider } from './provider'
export function createApp(provider: Provider = greenhouse, deadline = 18000) {
  const app = new Hono<{ Bindings: Bindings }>()
  let active = 0
  app.onError((error, c) => {
    const failure =
      error instanceof Failure ? error : new Failure('unavailable', 503)
    return c.json({ error: failure.code }, failure.status)
  })
  app.use('*', async (c, next) => {
    c.header('Cache-Control', 'no-store')
    c.header('X-Content-Type-Options', 'nosniff')
    c.header('Cross-Origin-Resource-Policy', 'same-origin')
    if (new URL(c.req.url).search)
      return c.json({ error: 'invalid_request' }, 400)
    if (c.req.method !== (c.req.path === '/api/health' ? 'GET' : 'POST'))
      return c.json({ error: 'method' }, 405)
    await next()
  })
  app.get('/api/health', (c) => c.json({ status: 'ok' }))
  app.post('/api/research', async (c) => {
    const req = c.req.raw
    if (
      !/^application\/json(?:;\s*charset=utf-8)?$/i.test(
        req.headers.get('Content-Type') ?? '',
      ) ||
      req.headers.has('content-encoding')
    )
      throw new Failure('media', 415)
    if (active >= 4) throw new Failure('busy', 503)
    active++
    const task = new AbortController()
    const timer = setTimeout(() => task.abort(), deadline)
    const cancel = () => task.abort()
    req.signal.addEventListener('abort', cancel, { once: true })
    try {
      req.signal.throwIfAborted()
      await protect(req, c.env ?? {}, task.signal)
      const parsed = requestSchema.safeParse(
        await readJson(req, 1024, task.signal, true),
      )
      if (!parsed.success) throw new Failure('invalid_request', 400)
      const company = provider.resolve(parsed.data.company)
      if (typeof company === 'string')
        throw new Failure(company, company === 'ambiguous' ? 409 : 404)
      const result = await provider.search(
        company,
        parsed.data.role,
        task.signal,
      )
      task.signal.throwIfAborted()
      const json = JSON.stringify(result)
      if (new TextEncoder().encode(json).length > 400000)
        throw new Failure('provider_too_large')
      return c.body(json, 200, {
        'Content-Type': 'application/json; charset=utf-8',
      })
    } catch (err) {
      if (req.signal.aborted) throw new Failure('cancelled', 400)
      if (task.signal.aborted) throw new Failure('timeout', 504)
      throw err
    } finally {
      task.abort()
      clearTimeout(timer)
      req.signal.removeEventListener('abort', cancel)
      active--
    }
  })
  app.notFound((c) => c.json({ error: 'not_found' }, 404))
  return app
}
export default createApp()
