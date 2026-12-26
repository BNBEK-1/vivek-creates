import { Failure, external } from './bounds'
export interface Bindings {
  LOCAL?: string
  APP_ORIGIN?: string
  TURNSTILE_SECRET?: string
  RATE_LIMIT?: { limit(params: { key: string }): Promise<{ success: boolean }> }
}
const local = new Map<string, { until: number; count: number }>()
export async function protect(
  req: Request,
  env: Bindings,
  signal: AbortSignal,
) {
  const origin = req.headers.get('origin')
  const host = new URL(req.url)
  const dev =
    env.LOCAL === '1' &&
    host.hostname === '127.0.0.1' &&
    host.protocol === 'http:'
  if (dev) {
    if (
      ![
        'http://127.0.0.1:5173',
        'http://127.0.0.1:4174',
        'http://127.0.0.1:8787',
      ].includes(origin ?? '')
    )
      throw new Failure('origin', 403)
    const now = Date.now()
    const bucket = local.get('loopback')
    if (!bucket || bucket.until <= now)
      local.set('loopback', { until: now + 60000, count: 1 })
    else if (++bucket.count > 20) throw new Failure('rate_limited', 429)
    return
  }
  if (
    !env.APP_ORIGIN ||
    !env.TURNSTILE_SECRET ||
    !env.RATE_LIMIT ||
    host.protocol !== 'https:'
  )
    throw new Failure('unavailable', 503)
  if (origin !== env.APP_ORIGIN || host.origin !== origin)
    throw new Failure('origin', 403)
  const key = req.headers.get('CF-Connecting-IP')
  if (!key) throw new Failure('unavailable', 503)
  if (!(await env.RATE_LIMIT.limit({ key })).success)
    throw new Failure('rate_limited', 429)
  const token = req.headers.get('X-Turnstile-Token')
  if (!token || token.length > 2048) throw new Failure('challenge', 403)
  const res = await external(
    'https://challenges.cloudflare.com/turnstile/v0/siteverify',
    signal,
    8192,
    {
      method: 'POST',
      body: new URLSearchParams({
        secret: env.TURNSTILE_SECRET,
        response: token,
      }),
    },
  )
  if (
    !res ||
    typeof res !== 'object' ||
    !('success' in res) ||
    res.success !== true ||
    !('hostname' in res) ||
    res.hostname !== host.hostname ||
    !('action' in res) ||
    res.action !== 'research'
  )
    throw new Failure('challenge', 403)
}
