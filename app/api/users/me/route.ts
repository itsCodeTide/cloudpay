import { NextRequest, NextResponse } from 'next/server'
import { backendProxy } from '@/lib/backend-proxy'
import { getUserFromHeader, mapUser, supabaseAdmin } from '@/frontend/lib/supabase-server'

export async function GET(request: NextRequest) {
  try {
    const user = await getUserFromHeader(request)
    if (!user) return NextResponse.json({ message: 'Authentication required' }, { status: 401 })
    return NextResponse.json(user)
  } catch (error) {
    return NextResponse.json({ message: error instanceof Error ? error.message : 'Failed to fetch user' }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  const currentUser = await getUserFromHeader(request)
  if (!currentUser) return NextResponse.json({ message: 'Authentication required' }, { status: 401 })

  try {
    const body = await request.json()
    const fullName = String(body.fullName || '').trim()
    const phone = String(body.phone || '').trim()
    const email = String(body.email || currentUser.email).trim().toLowerCase()
    if (email !== currentUser.email.toLowerCase()) {
      return NextResponse.json({ message: 'Change your email in your Clerk account settings.' }, { status: 400 })
    }
    if (fullName.length < 2 || fullName.length > 150) return NextResponse.json({ message: 'Name must be between 2 and 150 characters' }, { status: 400 })
    if (!/^\+?[0-9 ()-]{7,20}$/.test(phone)) return NextResponse.json({ message: 'Enter a valid phone number' }, { status: 400 })

    const headers = new Headers(request.headers)
    headers.delete('content-length')
    const upstreamRequest = new Request(request.url, {
      method: 'PUT',
      headers,
      body: JSON.stringify({ fullName, phone }),
    })
    const upstream = await backendProxy(upstreamRequest, '/users/me')
    if (!upstream.ok) return upstream
    const updated = await upstream.clone().json()
    const { data, error } = await supabaseAdmin.from('users').update({
      full_name: fullName,
      phone,
      updated_at: new Date().toISOString(),
    }).eq('id', currentUser.id).select().single()
    if (error) return NextResponse.json({ message: error.message }, { status: 500 })
    return NextResponse.json({ user: mapUser(data), emailChangePending: false, backendUser: updated })
  } catch (error) {
    return NextResponse.json({ message: error instanceof Error ? error.message : 'Unable to update profile' }, { status: 500 })
  }
}
