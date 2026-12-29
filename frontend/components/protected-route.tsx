'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2 } from 'lucide-react'
import { useAuth } from '@/frontend/lib/auth-context'

export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const { user, isAuthenticated, isLoading, error, retryProfileSync } = useAuth()

  useEffect(() => {
    if (!isLoading && !isAuthenticated) router.replace('/login')
  }, [isAuthenticated, isLoading, router])

  if (isLoading || !isAuthenticated) {
    return <div className="grid min-h-screen place-items-center bg-background"><Loader2 className="size-8 animate-spin text-primary" /></div>
  }

  if (error) {
    return (
      <main className="grid min-h-screen place-items-center bg-background px-6">
        <section className="w-full max-w-md rounded-2xl border border-border bg-card p-6 text-center shadow-sm">
          <h1 className="text-lg font-semibold">We couldn’t load your CloudPay profile</h1>
          <p className="mt-2 text-sm text-muted-foreground">{error}</p>
          <button className="mt-5 min-h-10 rounded-lg bg-primary px-5 text-sm font-medium text-primary-foreground" onClick={retryProfileSync}>
            Try again
          </button>
        </section>
      </main>
    )
  }

  if (!user) {
    return <div className="grid min-h-screen place-items-center bg-background"><Loader2 className="size-8 animate-spin text-primary" /></div>
  }

  return children
}
