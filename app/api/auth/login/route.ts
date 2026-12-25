import { NextResponse } from 'next/server'

export async function POST() {
  return NextResponse.json({ message: 'Use Clerk sign-in at /login.' }, { status: 410 })
}
