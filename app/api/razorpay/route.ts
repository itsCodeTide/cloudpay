import { NextResponse } from 'next/server'

// Financial writes belong to the Spring API. Until its provider adapter is
// configured, fail closed instead of accepting a client amount as a credit.
function unavailable() {
  return NextResponse.json(
    { error: 'Razorpay gateway is not configured. No payment was created or credited.' },
    { status: 503 }
  )
}

export async function POST() { return unavailable() }
export async function PUT() { return unavailable() }
