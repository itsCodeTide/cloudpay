import { NextRequest } from 'next/server'
import { backendProxy } from '@/lib/backend-proxy'

export async function GET(request: NextRequest) {
  return backendProxy(request, '/users/transaction-pin')
}

export async function POST(request: NextRequest) {
  return backendProxy(request, '/users/transaction-pin')
}
