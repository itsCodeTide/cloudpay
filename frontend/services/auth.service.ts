import type { AuthResponse } from '@/frontend/types'
import { apiRequest } from './api-client'

export const authService = {
  // Syncs the verified Clerk session into CloudPay's backend profile store.
  sync: () => apiRequest<AuthResponse>({ url: '/auth/sync', method: 'POST' }),
}
