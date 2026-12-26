export class Failure extends Error {
  constructor(
    readonly code: string,
    readonly status:
      400 | 403 | 404 | 409 | 413 | 415 | 429 | 502 | 503 | 504 = 502,
  ) {
    super(code)
  }
}
export async function readJson(
  input: Response | Request,
  max: number,
  signal: AbortSignal,
  client = false,
): Promise<unknown> {
  const invalid = () =>
    new Failure(
      client ? 'invalid_request' : 'invalid_provider',
      client ? 400 : 502,
    )
  const large = () =>
    new Failure(client ? 'too_large' : 'provider_too_large', client ? 413 : 502)
  signal.throwIfAborted()
  const reader = input.body?.getReader()
  if (!reader) throw invalid()
  const cancel = () => void reader.cancel().catch(() => undefined)
  signal.addEventListener('abort', cancel, { once: true })
  try {
    if (Number(input.headers.get('content-length')) > max) throw large()
    let bytes = 0,
      data = ''
    const decoder = new TextDecoder('utf-8', { fatal: true })
    while (true) {
      signal.throwIfAborted()
      const { done, value } = await reader.read()
      if (done) break
      bytes += value.length
      if (bytes > max) throw large()
      data += decoder.decode(value, { stream: true })
    }
    return JSON.parse(data + decoder.decode())
  } catch (e) {
    cancel()
    throw e instanceof Failure ? e : invalid()
  } finally {
    signal.removeEventListener('abort', cancel)
  }
}
export async function external(
  url: string,
  signal: AbortSignal,
  limit: number,
  init: RequestInit = {},
) {
  const response = await fetch(url, {
    ...init,
    redirect: 'manual',
    credentials: 'omit',
    signal,
  })
  if (
    !response.ok ||
    !response.headers
      .get('content-type')
      ?.toLowerCase()
      .startsWith('application/json')
  ) {
    await response.body?.cancel()
    if (response.status === 429) throw new Failure('rate_limited', 429)
    throw new Failure(response.ok ? 'invalid_provider' : 'unavailable', 502)
  }
  return readJson(response, limit, signal)
}
