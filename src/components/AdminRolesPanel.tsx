import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../supabaseClient'

type Msg = { type: 'error' | 'ok'; text: string } | null
interface AdminRow { user_id: string; email: string }

// Relies on two RPC functions (see supabase/admin_roles.sql):
//   list_admins()                                  -> rows of { user_id, email }
//   set_admin_role(p_email text, p_is_admin bool)  -> void
// Both are SECURITY DEFINER and check that the caller is already an admin,
// so no service-role key is needed in the front end.
export default function AdminRolesPanel({ currentEmail }: { currentEmail: string }) {
  const [admins, setAdmins] = useState<AdminRow[]>([])
  const [email, setEmail] = useState('')
  const [msg, setMsg] = useState<Msg>(null)
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    const { data, error } = await supabase.rpc('list_admins')
    if (error) return setMsg({ type: 'error', text: error.message })
    setAdmins((data ?? []) as AdminRow[])
  }, [])
  useEffect(() => { load() }, [load])

  async function grant(e: React.FormEvent) {
    e.preventDefault()
    const em = email.trim().toLowerCase()
    if (!em) return setMsg({ type: 'error', text: 'Email is required.' })
    setBusy(true)
    setMsg(null)
    const { error } = await supabase.rpc('set_admin_role', { p_email: em, p_is_admin: true })
    setBusy(false)
    if (error) return setMsg({ type: 'error', text: error.message })
    setMsg({ type: 'ok', text: `${em} is now an admin.` })
    setEmail('')
    load()
  }

  async function revoke(a: AdminRow) {
    if (!window.confirm(`Remove admin role from ${a.email}?`)) return
    setBusy(true)
    setMsg(null)
    const { error } = await supabase.rpc('set_admin_role', { p_email: a.email, p_is_admin: false })
    setBusy(false)
    if (error) return setMsg({ type: 'error', text: error.message })
    setMsg({ type: 'ok', text: `Removed admin role from ${a.email}.` })
    load()
  }

  return (
    <section className="grid">
      <form className="card" onSubmit={grant}>
        <h2>Assign admin role</h2>
        <label>User email
          <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="user@example.com" />
        </label>
        <p className="muted"><small>The user must already have an account.</small></p>
        <Message msg={msg} />
        <button className="primary" disabled={busy}>{busy ? 'Saving…' : 'Make admin'}</button>
      </form>
      <div className="card">
        <h2>Current admins ({admins.length})</h2>
        {admins.length === 0 && <p className="muted">None found.</p>}
        <div className="chips">
          {admins.map(a => (
            <span className="chip" key={a.user_id}>
              {a.email}
              {a.email.toLowerCase() !== currentEmail.toLowerCase() && (
                <button type="button" className="x" disabled={busy} title={`Remove ${a.email}`}
                  aria-label={`Remove ${a.email}`} onClick={() => revoke(a)}>×</button>
              )}
            </span>
          ))}
        </div>
      </div>
    </section>
  )
}

function Message({ msg }: { msg: Msg }) {
  return msg ? <p className={`msg ${msg.type}`} role="status">{msg.text}</p> : null
}
