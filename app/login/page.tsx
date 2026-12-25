'use client'

import Link from 'next/link'
import { SignIn } from '@clerk/nextjs'
import { Zap } from 'lucide-react'

export default function LoginPage() {
  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-logo">
          <div className="auth-logo-icon"><Zap className="size-6" fill="currentColor" /></div>
          <span className="auth-logo-text">CloudPay</span>
        </div>
        <div className="auth-header">
          <h1 className="auth-title">Welcome back</h1>
          <p className="auth-subtitle">Sign in securely with Clerk</p>
        </div>
        <SignIn routing="hash" signUpUrl="/register" />
        <p className="auth-footer">
          New to CloudPay? <Link href="/register" className="auth-link">Create an account</Link>
        </p>
      </div>
    </div>
  )
}
