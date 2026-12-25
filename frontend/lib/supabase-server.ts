import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { User, Transaction, DashboardResponse, GenerateQrResponse } from '@/frontend/types'
import { NextRequest } from 'next/server'
import { verifyToken } from '@clerk/nextjs/server'
import { clerkUserIdToUuid } from './clerk-user-id'

function requiredEnv(...names: string[]) {
  const value = names.map(name => process.env[name]).find(Boolean)
  if (!value) throw new Error(`Missing required environment variable: ${names.join(' or ')}`)
  return value
}

function lazyClient(resolve: () => SupabaseClient<any>) {
  return new Proxy({} as SupabaseClient<any>, {
    get(_target, property) {
      const client = resolve()
      const value: unknown = Reflect.get(client, property, client)
      return typeof value === 'function' ? value.bind(client) : value
    },
  })
}

// Resolve secrets at request time so production credentials are never required
// as Docker/Next build arguments or in CI build environments.
export const supabaseAdmin = lazyClient(() => createClient(
  requiredEnv('SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_URL'),
  requiredEnv('SUPABASE_SECRET_KEY', 'SUPABASE_SERVICE_ROLE_KEY'),
  { auth: { autoRefreshToken: false, persistSession: false } },
))

export const supabaseClient = lazyClient(() => createClient(
  requiredEnv('SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_URL'),
  requiredEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', 'NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY'),
))

export function mapUser(row: any): User {
  return {
    id: row.id,
    email: row.email,
    fullName: row.full_name || row.email?.split('@')[0] || 'CloudPay User',
    phone: row.phone || null,
    upiId: row.upi_id || null,
    role: row.role || 'USER',
    kycVerified: Boolean(row.kyc_verified),
    kycStatus: row.kyc_status || (row.kyc_verified ? 'VERIFIED' : 'NOT_STARTED'),
    pendingEmail: row.pending_email || null,
    createdAt: row.created_at || new Date().toISOString(),
  }
}

export function mapTransaction(row: any): Transaction {
  return {
    id: row.id,
    transactionRef: row.transaction_ref,
    senderId: row.sender_id,
    receiverId: row.receiver_id,
    senderUpiId: row.sender_upi_id,
    receiverUpiId: row.receiver_upi_id,
    amount: Number(row.amount),
    remark: row.remark || null,
    status: row.status,
    createdAt: row.created_at,
    completedAt: row.completed_at || row.updated_at || null,
  }
}

/**
 * Ensures user profile exists in public.users and provides a default bank account
 */
export async function ensureUserProfile(
  userId: string,
  email: string,
  fullName?: string,
  phone?: string
): Promise<User> {
  // Check if profile exists
  const { data: existing } = await supabaseAdmin
    .from('users')
    .select('*')
    .eq('id', userId)
    .single()

  const safeFullName = fullName?.trim() || existing?.full_name || email.split('@')[0]
  const cleanHandle = safeFullName.toLowerCase().replace(/[^a-z0-9]/g, '') || 'user'
  const defaultUpi = `${cleanHandle}@cloudpay`

  let userRow = existing
  if (!userRow) {
    const { data: inserted, error: insertError } = await supabaseAdmin
      .from('users')
      .upsert({
        id: userId,
        email: email.toLowerCase(),
        full_name: safeFullName,
        phone: phone?.trim() || null,
        upi_id: defaultUpi,
        role: 'USER',
        is_verified: true,
      })
      .select()
      .single()

    if (insertError) {
      console.error('[SupabaseServer] Failed to insert profile:', insertError)
      throw new Error(`Profile creation failed: ${insertError.message}`)
    }
    userRow = inserted
  } else if (email && userRow.email !== email.toLowerCase()) {
    // Supabase only reaches this branch after the user confirms an email change.
    const { data: updated } = await supabaseAdmin.from('users').update({
      email: email.toLowerCase(),
      pending_email: null,
      email_verified_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }).eq('id', userId).select().single()
    if (updated) userRow = updated
  }

  return mapUser(userRow)
}

export async function getUserFromHeader(
  req: Request | NextRequest | { headers: { get(name: string): string | null } }
): Promise<User | null> {
  const authHeader = req.headers.get('Authorization')
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null
  }

  const token = authHeader.substring(7).trim()
  if (!token) return null

  try {
    const parties = requiredEnv('CLERK_AUTHORIZED_PARTIES').split(',').map(value => value.trim()).filter(Boolean)
    const claims = await verifyToken(token, {
      secretKey: requiredEnv('CLERK_SECRET_KEY'),
      issuer: requiredEnv('CLERK_ISSUER_URL'),
      authorizedParties: parties,
    })
    const subject = typeof claims.sub === 'string' ? claims.sub : ''
    const email = typeof claims.email === 'string' ? claims.email : ''
    if (!subject || !email) return null
    return ensureUserProfile(
      clerkUserIdToUuid(subject),
      email,
      typeof claims.full_name === 'string' ? claims.full_name : undefined,
      typeof claims.phone === 'string' ? claims.phone : undefined,
    )
  } catch (error) {
    console.warn('[ClerkAuth] Session token verification failed')
    return null
  }
}
