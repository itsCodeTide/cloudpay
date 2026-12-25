import { NextRequest, NextResponse } from 'next/server'
import { backendProxy } from '@/lib/backend-proxy'

export async function GET(request: NextRequest) {
  const query = new URL(request.url).searchParams.toString()
  return backendProxy(request, `/bank-accounts${query ? `?${query}` : ''}`)
}

export async function POST(request: NextRequest) {
  return backendProxy(request, '/bank-accounts')
}

export async function PUT(request: NextRequest) {
  const id = new URL(request.url).searchParams.get('id')
  if (!id) return NextResponse.json({ message: 'Account ID required' }, { status: 400 })
  return backendProxy(request, `/bank-accounts/${encodeURIComponent(id)}/primary`)
}

export async function DELETE(request: NextRequest) {
  const id = new URL(request.url).searchParams.get('id')
  if (!id) return NextResponse.json({ message: 'Account ID required' }, { status: 400 })
  return backendProxy(request, `/bank-accounts/${encodeURIComponent(id)}`)
}
