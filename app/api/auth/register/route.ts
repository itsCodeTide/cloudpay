import { NextResponse } from 'next/server'

export async function POST() {
  return NextResponse.json({ message: 'Use Clerk sign-up at /register.' }, { status: 410 })
}
