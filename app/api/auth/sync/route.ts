import { NextRequest, NextResponse } from 'next/server'
import { backendProxy } from '@/lib/backend-proxy'
import { getUserFromHeader } from '@/frontend/lib/supabase-server'

export async function POST(request: NextRequest) {
  const user = await getUserFromHeader(request)
  if (!user) return NextResponse.json({ message: 'Valid Clerk session required' }, { status: 401 })
  return backendProxy(request, '/auth/sync')
}
