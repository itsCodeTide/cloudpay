import { NextResponse } from 'next/server'

export async function POST() {
  return NextResponse.json({ message: 'Clerk manages session renewal.' }, { status: 410 })
}
