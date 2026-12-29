import { NextRequest } from 'next/server'
import { backendProxy } from '@/lib/backend-proxy'

export async function GET(request: NextRequest) {
  const query = new URL(request.url).searchParams.toString()
  return backendProxy(request, `/transactions${query ? `?${query}` : ''}`)
}
