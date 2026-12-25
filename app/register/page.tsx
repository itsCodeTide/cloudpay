'use client'

import Link from 'next/link'
import { SignUp } from '@clerk/nextjs'
import { Zap } from 'lucide-react'

export default function RegisterPage() {
  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-logo">
          <div className="auth-logo-icon"><Zap className="size-6" fill="currentColor" /></div>
          <span className="auth-logo-text">CloudPay</span>
        </div>
        <div className="auth-header">
          <h1 className="auth-title">Create your account</h1>
          <p className="auth-subtitle">Start with a secure Clerk sign-in</p>
        </div>
        <SignUp routing="hash" signInUrl="/login" />
        <p className="auth-footer">
          Already registered? <Link href="/login" className="auth-link">Sign in</Link>
        </p>
      </div>
    </div>
  )
}
