import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../supabaseClient'

// Bucket for the images the public pages use (see supabase/site_images_bucket.sql).
export const SITE_BUCKET = 'site-images'

type Msg = { type: 'error' | 'ok'; text: string } | null

// One slot per file name the front end asks for. Uploading to a slot saves the
// file in the bucket under exactly this name (replacing any previous one).
const SLOTS: { file: string; where: string }[] = [
  { file: 'IMG_6259.webp', where: 'Home – background slideshow (1st and 3rd)' },
  { file: 'IMG_6262.webp', where: 'Home – background slideshow (2nd)' },
  { file: 'IMG_6266.PNG', where: 'Home – postcard in the middle; also Match – postcard at top right' },
  { file: 'postcard-editor.png', where: 'Postcard editor – postcard image (center)' },
  { file: 'auth-bg.jpg', where: 'Sign in / Sign up – left photo' },
  { file: 'sign-in.png', where: 'Sign in – handwritten title' },
  { file: 'sign-up.png', where: 'Sign up – handwritten title' },
  { file: 'no-account.png', where: 'Sign in – "No account? Sign up" button' },
  { file: 'have-account.png', where: 'Sign up – "Have an account? Sign in" button' },
  { file: 'next.png', where: 'Next button (Sign in, Profile, Interests)' },
  { file: 'profile-bg.jpg', where: 'Profile and Interests – left photo' },
  { file: 'my-profile.png', where: 'Profile – handwritten title' },
  { file: 'landing-forest.jpg', where: 'Landing – forest background' },
  { file: 'landing-envelope-front.png', where: 'Landing – envelope front' },
  { file: 'landing-wax-seal.png', where: 'Landing – wax seal' },
  { file: 'landing-postcard.png', where: 'Landing – postcard that slides out' },
  { file: 'landing-stamp.png', where: 'Landing – stamp on the postcard' },
  { file: 'send-pigeon.png', where: 'Review – pigeon that flies across the screen after Send (transparent PNG)' },
  { file: 'main-hero.jpg', where: 'Main page – hero photo (top right)' },
  { file: 'avatar-default.png', where: 'Main page and Match – default avatar on recommendation cards' },
]

export default function SiteImagesPanel() {
  const [present, setPresent] = useState<Record<string, string>>({}) // file -> updated_at
  const [loaded, setLoaded] = useState(false)
  const [msg, setMsg] = useState<Msg>(null)
  const [busy, setBusy] = useState<string | null>(null)

  const load = useCallback(async () => {
    const { data, error } = await supabase.storage.from(SITE_BUCKET).list('', { limit: 200 })
    if (error) return setMsg({ type: 'error', text: error.message })
    const map: Record<string, string> = {}
    for (const f of data ?? []) map[f.name] = f.updated_at ?? f.created_at ?? ''
    setPresent(map)
    setLoaded(true)
  }, [])
  useEffect(() => { load() }, [load])

  async function assign(slotFile: string, file: File | undefined) {
    if (!file) return
    if (!file.type.startsWith('image/')) return setMsg({ type: 'error', text: 'Please choose an image file.' })
    setBusy(slotFile)
    setMsg(null)
    const { error } = await supabase.storage.from(SITE_BUCKET)
      .upload(slotFile, file, { upsert: true, contentType: file.type })
    setBusy(null)
    if (error) return setMsg({ type: 'error', text: error.message })
    setMsg({ type: 'ok', text: `Saved ${file.name} as ${slotFile}.` })
    load()
  }

  const missing = SLOTS.filter(s => loaded && !present[s.file]).length

  return (
    <section className="card">
      <h2>Site images</h2>
      <p className="muted">
        Bucket <b>{SITE_BUCKET}</b>. Each row is an image the public pages use.
        {loaded && (missing ? ` ${missing} still missing.` : ' All present.')}
        {' '}Choose a file on a row to assign it; it is stored under the row’s file name, and choosing another replaces it.
      </p>
      <Message msg={msg} />
      <ul className="slots">
        {SLOTS.map(s => {
          const have = !!present[s.file]
          const url = supabase.storage.from(SITE_BUCKET).getPublicUrl(s.file).data.publicUrl
          return (
            <li key={s.file} className={have ? 'slot' : 'slot missing'}>
              <div className="thumb">
                {have ? <img src={`${url}?v=${encodeURIComponent(present[s.file])}`} alt={s.file} loading="lazy" /> : <span>missing</span>}
              </div>
              <div className="info">
                <b>{s.file}</b>
                <small className="muted">{s.where}</small>
              </div>
              <label className="pick">
                <span className="btn">{busy === s.file ? 'Uploading…' : have ? 'Replace' : 'Assign'}</span>
                <input type="file" accept="image/*" hidden disabled={busy !== null}
                  onChange={e => { assign(s.file, e.target.files?.[0]); e.target.value = '' }} />
              </label>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

function Message({ msg }: { msg: Msg }) {
  return msg ? <p className={`msg ${msg.type}`} role="status">{msg.text}</p> : null
}
