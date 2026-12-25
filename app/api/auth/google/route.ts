import { NextResponse } from 'next/server'

// The previous endpoint minted a local token from a caller-supplied email.
// Google sign-in now goes through Supabase OAuth at /auth/callback.
export async function POST() {
  return NextResponse.json(
    { message: 'Use the Supabase OAuth sign-in flow. Email-only token exchange is disabled.' },
    { status: 410 }
  )
}
