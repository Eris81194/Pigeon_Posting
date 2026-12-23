import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '../supabaseClient'
import AdminDashboard from './AdminDashboard'

export default function AdminPage() {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [mode, setMode] = useState<'signin' | 'signup'>('signin')
  const [info, setInfo] = useState('')

  // null = not checked yet, true/false = server-verified result
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null)

  useEffect(() => {
    supabase.auth.getSession().then(({ data, error }) => {
      if (error) setError(error.message)
      setSession(data.session)
      setLoading(false)
    })
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])

  // Verify admin status server-side. list_admins() is SECURITY DEFINER and only
  // succeeds for admins, so a non-admin gets an error or doesn't appear in the list.
  const userId = session?.user.id
  useEffect(() => {
    if (!userId) { setIsAdmin(null); return }
    let cancelled = false
    setIsAdmin(null)
    supabase.rpc('list_admins').then(({ data, error }) => {
      if (cancelled) return
      if (error) {
        setError(error.message)
        setIsAdmin(false)
        return
      }
      setIsAdmin(((data ?? []) as { user_id: string }[]).some(a => a.user_id === userId))
    })
    return () => { cancelled = true }
  }, [userId])

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError('')
    setInfo('')
    if (mode === 'signin') {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) setError(error.message)
    } else {
      const { data, error } = await supabase.auth.signUp({ email, password })
      if (error) setError(error.message)
      else if (!data.session) {
        setInfo('Account created. Confirm your email, then sign in.')
        setMode('signin')
      }
    }
    setBusy(false)
  }

  function switchMode() {
    setMode(mode === 'signin' ? 'signup' : 'signin')
    setError('')
    setInfo('')
  }

  async function signOut() {
    const { error } = await supabase.auth.signOut()
    if (error) setError(error.message)
  }

  if (loading) return <div className="admin-root"><p className="center muted">Loading…</p></div>

  if (!session) {
    return (
      <div className="admin-root">
      <main className="login card">
        <h1>🕊️ Pigeon Posting</h1>
        <p className="muted">{mode === 'signin' ? 'Sign in' : 'Create an account'}</p>
        <form onSubmit={submit}>
          <label>Email
            <input type="email" value={email} onChange={e => setEmail(e.target.value)} required autoFocus />
          </label>
          <label>Password
            <input type="password" value={password} onChange={e => setPassword(e.target.value)} required
              minLength={6} autoComplete={mode === 'signin' ? 'current-password' : 'new-password'} />
          </label>
          {error && <p className="msg error">{error}</p>}
          {info && <p className="msg ok">{info}</p>}
          <button className="primary" disabled={busy}>
            {busy ? 'Please wait…' : mode === 'signin' ? 'Sign in' : 'Sign up'}
          </button>
        </form>
        <p className="muted switch">
          {mode === 'signin' ? 'New here?' : 'Already have an account?'}{' '}
          <a href="#" onClick={e => { e.preventDefault(); switchMode() }}>
            {mode === 'signin' ? 'Sign up' : 'Sign in'}
          </a>
        </p>
      </main>
      </div>
    )
  }

  if (isAdmin === null) return <div className="admin-root"><p className="center muted">Checking permissions…</p></div>

  if (!isAdmin) {
    return (
      <div className="admin-root">
        <main className="login card">
          <h1>🕊️ Access denied</h1>
          <p className="muted">{session.user.email} is not an admin.</p>
          {error && <p className="msg error">{error}</p>}
          <button className="primary" onClick={signOut}>Sign out</button>
        </main>
      </div>
    )
  }

  return (
    <div className="admin-root">
      <AdminDashboard email={session.user.email ?? ''} onSignOut={signOut} />
    </div>
  )
}
