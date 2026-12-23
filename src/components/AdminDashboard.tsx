import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../supabaseClient'
import AdminRolesPanel from './AdminRolesPanel'
import SiteImagesPanel from './SiteImagesPanel'

// Storage bucket names – confirm these match the buckets in your Supabase project.
const BUCKETS = { STAMP: 'Stamps', IMAGE: 'Images' } as const
type Kind = keyof typeof BUCKETS
type Tab = 'INTEREST' | 'ROLES' | 'SITE' | Kind
type Msg = { type: 'error' | 'ok'; text: string } | null

interface Interest { Inter_ID: number; Type: string; Name: string }
interface Media { id: number; country: string; File: string }

const TABS: { key: Tab; label: string }[] = [
  { key: 'INTEREST', label: '🎯 Interests' },
  { key: 'STAMP', label: '🏷️ Stamps' },
  { key: 'IMAGE', label: '🖼️ Images' },
  { key: 'SITE', label: '🌄 Site images' },
  { key: 'ROLES', label: '🔑 Admin roles' },
]

export default function AdminDashboard({ email, onSignOut }: { email: string; onSignOut: () => void }) {
  const [tab, setTab] = useState<Tab>('INTEREST')
  return (
    <div className="layout">
      <header>
        <h1>🕊️ Admin dashboard</h1>
        <Link to="/home" className="home-btn" aria-label="Home" title="Home">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
            strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M3 11l9-8 9 8" />
            <path d="M5 10v10h14V10" />
            <path d="M10 20v-6h4v6" />
          </svg>
        </Link>
        <span className="muted">{email}</span>
        <button onClick={onSignOut}>Sign out</button>
      </header>
      <nav>
        {TABS.map(t => (
          <button key={t.key} className={tab === t.key ? 'tab active' : 'tab'} onClick={() => setTab(t.key)}>
            {t.label}
          </button>
        ))}
      </nav>
      {tab === 'INTEREST' ? <InterestPanel /> : tab === 'ROLES' ? <AdminRolesPanel currentEmail={email} /> : tab === 'SITE' ? <SiteImagesPanel /> : <MediaPanel key={tab} kind={tab} />}
    </div>
  )
}

function Message({ msg }: { msg: Msg }) {
  return msg ? <p className={`msg ${msg.type}`} role="status">{msg.text}</p> : null
}

function InterestPanel() {
  const [items, setItems] = useState<Interest[]>([])
  const [type, setType] = useState('')
  const [name, setName] = useState('')
  const [msg, setMsg] = useState<Msg>(null)
  const [busy, setBusy] = useState(false)
  const [editing, setEditing] = useState<Interest | null>(null)

  const load = useCallback(async () => {
    const { data, error } = await supabase
      .from('interest').select('Inter_ID, Type, Name').order('Type').order('Name')
    if (error) return setMsg({ type: 'error', text: error.message })
    setItems(data ?? [])
  }, [])
  useEffect(() => { load() }, [load])

  function startEdit(i: Interest) {
    setEditing(i)
    setType(i.Type)
    setName(i.Name)
    setMsg(null)
  }

  function cancelEdit() {
    setEditing(null)
    setName('')
    setMsg(null)
  }

  async function add(e: React.FormEvent) {
    e.preventDefault()
    const t = type.trim(), n = name.trim()
    if (!t || !n) return setMsg({ type: 'error', text: 'Both Type and Name are required.' })
    if (items.some(i => i.Inter_ID !== editing?.Inter_ID && i.Type.toLowerCase() === t.toLowerCase() && i.Name.toLowerCase() === n.toLowerCase()))
      return setMsg({ type: 'error', text: `"${n}" already exists under ${t}.` })
    setBusy(true)
    if (editing) {
      const { data, error } = await supabase.from('interest')
        .update({ Type: t, Name: n }).eq('Inter_ID', editing.Inter_ID).select()
      setBusy(false)
      if (error) return setMsg({ type: 'error', text: error.message })
      if (!data?.length) return setMsg({ type: 'error', text: 'Nothing was updated. You may not have permission.' })
      setMsg({ type: 'ok', text: `Updated "${n}".` })
      setEditing(null)
      setName('')
      load()
      return
    }
    const { error } = await supabase.from('interest').insert({ Type: t, Name: n })
    setBusy(false)
    if (error) return setMsg({ type: 'error', text: error.message })
    setMsg({ type: 'ok', text: `Added "${n}" to ${t}.` })
    setName('')
    load()
  }

  async function remove(i: Interest) {
    if (!window.confirm(`Delete interest "${i.Name}" (${i.Type})? This cannot be undone.`)) return
    setBusy(true)
    const { data, error } = await supabase.from('interest').delete().eq('Inter_ID', i.Inter_ID).select()
    setBusy(false)
    if (error) return setMsg({ type: 'error', text: error.message })
    if (!data?.length) return setMsg({ type: 'error', text: 'Nothing was deleted. You may not have permission.' })
    setMsg({ type: 'ok', text: `Deleted "${i.Name}".` })
    load()
  }

  const types = [...new Set(items.map(i => i.Type))]

  return (
    <section className="grid">
      <form className="card" onSubmit={add}>
        <h2>{editing ? 'Edit interest' : 'Add an interest'}</h2>
        <label>Type
          <input list="types" value={type} onChange={e => setType(e.target.value)} placeholder="e.g. Hobby" />
          <datalist id="types">{types.map(t => <option key={t} value={t} />)}</datalist>
        </label>
        <label>Name <small>{name.length}/10</small>
          <input value={name} maxLength={10} onChange={e => setName(e.target.value)} placeholder="e.g. Hiking" />
        </label>
        <Message msg={msg} />
        <button className="primary" disabled={busy}>
          {busy ? 'Saving…' : editing ? 'Update interest' : 'Add interest'}
        </button>
        {editing && <button type="button" disabled={busy} onClick={cancelEdit}>Cancel</button>}
      </form>
      <div className="card">
        <h2>Existing interests ({items.length})</h2>
        {items.length === 0 && <p className="muted">None yet.</p>}
        {types.map(t => (
          <div key={t}>
            <h3>{t}</h3>
            <div className="chips">
              {items.filter(i => i.Type === t).map(i => (
                <span className="chip" key={i.Inter_ID}>
                  {i.Name}
                  <button type="button" className="x" disabled={busy} title={`Edit ${i.Name}`} aria-label={`Edit ${i.Name}`} onClick={() => startEdit(i)}>✎</button>
                  <button type="button" className="x" disabled={busy} title={`Delete ${i.Name}`} aria-label={`Delete ${i.Name}`} onClick={() => remove(i)}>×</button>
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}

function MediaPanel({ kind }: { kind: Kind }) {
  const bucket = BUCKETS[kind]
  const idCol = kind === 'STAMP' ? 'STP_ID' : 'IMG_ID'
  const label = kind === 'STAMP' ? 'stamp' : 'image'
  const [items, setItems] = useState<Media[]>([])
  const [country, setCountry] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState('')
  const [msg, setMsg] = useState<Msg>(null)
  const [busy, setBusy] = useState(false)
  const [editing, setEditing] = useState<Media | null>(null)

  function startEdit(i: Media) {
    setEditing(i)
    setCountry(i.country)
    setFile(null)
    setMsg(null)
  }

  function cancelEdit() {
    setEditing(null)
    setCountry('')
    setFile(null)
    setMsg(null)
  }

  const load = useCallback(async () => {
    const { data, error } = await supabase
      .from(label).select(`${idCol}, country, File`).order(idCol, { ascending: false }).limit(24)
    if (error) return setMsg({ type: 'error', text: error.message })
    const rows = (data ?? []) as unknown as Record<string, unknown>[]
    setItems(rows.map(r => ({ id: r[idCol] as number, country: r.country as string, File: r.File as string })))
  }, [label, idCol])
  useEffect(() => { load() }, [load])

  useEffect(() => {
    if (!file) { setPreview(''); return }
    const url = URL.createObjectURL(file)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [file])

  function pick(f: File | undefined) {
    if (f && !f.type.startsWith('image/')) return setMsg({ type: 'error', text: 'Please choose an image file.' })
    setMsg(null)
    setFile(f ?? null)
  }

  async function upload(e: React.FormEvent) {
    e.preventDefault()
    const c = country.trim()
    if (!c) return setMsg({ type: 'error', text: 'Country is required.' })

    // Editing an existing row: update the country, and optionally replace the file
    if (editing) {
      setBusy(true)
      setMsg(null)
      let newPath: string | null = null
      if (file) {
        const ext = (file.name.split('.').pop() ?? 'png').toLowerCase().replace(/[^a-z0-9]/g, '')
        const up = await supabase.storage.from(bucket).upload(`${crypto.randomUUID()}.${ext}`, file, { contentType: file.type })
        if (up.error) { setBusy(false); return setMsg({ type: 'error', text: up.error.message }) }
        newPath = up.data.path
      }
      const { data, error } = await supabase.from(label)
        .update(newPath ? { country: c, File: newPath } : { country: c })
        .eq(idCol, editing.id).select()
      if (error || !data?.length) {
        // undo the new upload so nothing is orphaned
        const rm = newPath ? await supabase.storage.from(bucket).remove([newPath]) : null
        setBusy(false)
        const text = error ? error.message : 'Nothing was updated. You may not have permission.'
        return setMsg({ type: 'error', text: text + (rm?.error ? ` (cleanup failed: ${rm.error.message})` : '') })
      }
      // row now points at the new file; remove the old one
      const old = newPath ? await supabase.storage.from(bucket).remove([editing.File]) : null
      setBusy(false)
      if (old?.error) setMsg({ type: 'error', text: `Updated, but the old file could not be removed: ${old.error.message}` })
      else setMsg({ type: 'ok', text: `Updated ${label} for ${c}.` })
      setEditing(null)
      setFile(null)
      setCountry('')
      load()
      return
    }

    if (!file) return setMsg({ type: 'error', text: `Choose an ${label} file first.` })
    const ext = (file.name.split('.').pop() ?? 'png').toLowerCase().replace(/[^a-z0-9]/g, '')
    const path = `${crypto.randomUUID()}.${ext}`
    setBusy(true)
    setMsg(null)

    // 1. upload the file to the bucket
    const up = await supabase.storage.from(bucket).upload(path, file, { contentType: file.type })
    if (up.error) { setBusy(false); return setMsg({ type: 'error', text: up.error.message }) }

    // 2. save the path in the table; undo the upload if this fails
    const ins = await supabase.from(label).insert({ country: c, File: up.data.path })
    if (ins.error) {
      const rm = await supabase.storage.from(bucket).remove([up.data.path])
      setBusy(false)
      return setMsg({ type: 'error', text: ins.error.message + (rm.error ? ` (cleanup failed: ${rm.error.message})` : '') })
    }
    setBusy(false)
    setMsg({ type: 'ok', text: `Uploaded ${label} for ${c}.` })
    setFile(null)
    setCountry('')
    load()
  }

  async function remove(i: Media) {
    if (!window.confirm(`Delete this ${label} (${i.country})? This cannot be undone.`)) return
    setBusy(true)
    setMsg(null)
    // 1. delete the row first so nothing points at a missing file
    const { data, error } = await supabase.from(label).delete().eq(idCol, i.id).select()
    if (error) { setBusy(false); return setMsg({ type: 'error', text: error.message }) }
    if (!data?.length) { setBusy(false); return setMsg({ type: 'error', text: 'Nothing was deleted. You may not have permission.' }) }
    // 2. then remove the file from the bucket
    const rm = await supabase.storage.from(bucket).remove([i.File])
    setBusy(false)
    if (rm.error) setMsg({ type: 'error', text: `Row deleted, but the file could not be removed: ${rm.error.message}` })
    else setMsg({ type: 'ok', text: `Deleted ${label} for ${i.country}.` })
    load()
  }

  return (
    <section className="grid">
      <form className="card" onSubmit={upload}>
        <h2>{editing ? `Edit ${label}` : `Upload a ${label}`}</h2>
        <label className={`drop ${file ? 'has' : ''}`}
          onDragOver={e => e.preventDefault()}
          onDrop={e => { e.preventDefault(); pick(e.dataTransfer.files[0]) }}>
          {preview ? <img src={preview} alt="Preview" />
            : editing ? <img src={supabase.storage.from(bucket).getPublicUrl(editing.File).data.publicUrl} alt="Current" />
            : <span>Click or drop an image here</span>}
          <input type="file" accept="image/*" hidden onChange={e => pick(e.target.files?.[0])} />
        </label>
        {file && <small className="muted">{file.name} · {(file.size / 1024).toFixed(0)} KB</small>}
        <label>Country
          <input value={country} maxLength={50} onChange={e => setCountry(e.target.value)} placeholder="e.g. Japan" />
        </label>
        <Message msg={msg} />
        <button className="primary" disabled={busy}>
          {busy ? 'Saving…' : editing ? `Update ${label}` : `Upload ${label}`}
        </button>
        {editing && <button type="button" disabled={busy} onClick={cancelEdit}>Cancel</button>}
        {editing && <small className="muted">Choose a new file only if you want to replace the current one.</small>}
      </form>
      <div className="card">
        <h2>Latest {label}s</h2>
        {items.length === 0 && <p className="muted">None yet.</p>}
        <div className="thumbs">
          {items.map(i => (
            <figure key={i.id}>
              <img src={supabase.storage.from(bucket).getPublicUrl(i.File).data.publicUrl} alt={i.country} loading="lazy" />
              <figcaption>{i.country}</figcaption>
              <button type="button" className="del" disabled={busy} onClick={() => startEdit(i)}>Edit</button>
              <button type="button" className="del" disabled={busy} onClick={() => remove(i)}>Delete</button>
            </figure>
          ))}
        </div>
      </div>
    </section>
  )
}
