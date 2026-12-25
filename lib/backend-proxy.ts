import { NextResponse } from 'next/server'

/** Forwards authenticated API calls without moving financial logic into Next.js. */
export async function backendProxy(request: Request, path: string) {
  const configuredBase = process.env.BACKEND_API_URL || process.env.NEXT_PUBLIC_API_URL
  if (!configuredBase) return NextResponse.json({ message: 'Backend API is not configured' }, { status: 503 })
  // Render Blueprint service references provide the private host:port without a scheme.
  const base = /^https?:\/\//i.test(configuredBase) ? configuredBase : `http://${configuredBase}`
  const headers = new Headers({ Accept: 'application/json' })
  for (const name of ['authorization', 'content-type', 'x-request-id']) {
    const value = request.headers.get(name)
    if (value) headers.set(name, value)
  }
  const idempotencyKey = request.headers.get('idempotency-key') || request.headers.get('x-idempotency-key')
  if (idempotencyKey) headers.set('Idempotency-Key', idempotencyKey)
  try {
    const upstream = await fetch(`${base.replace(/\/$/, '')}${path}`, {
      method: request.method,
      headers,
      body: ['GET', 'HEAD'].includes(request.method) ? undefined : await request.text(),
      cache: 'no-store',
      signal: AbortSignal.timeout(15_000),
    })
    return new NextResponse(await upstream.arrayBuffer(), {
      status: upstream.status,
      headers: { 'content-type': upstream.headers.get('content-type') || 'application/json' },
    })
  } catch {
    return NextResponse.json({ message: 'Backend API is unavailable' }, { status: 503 })
  }
}
