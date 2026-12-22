import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "../supabaseClient";

const IMAGE_BUCKET = "Images";
const imageUrl = (file: string) => supabase.storage.from(IMAGE_BUCKET).getPublicUrl(file).data.publicUrl;

interface Stamp { STP_ID: number; country: string; File: string }
interface BgImage { IMG_ID: number; country: string; File: string }
interface Draft { postId: number; receiver: string | null; country: string; text: string; stamp: Stamp | null; image: BgImage | null }

// Unsent postcards (temporary saves): postcards owned by me whose Post_ID is not in SEND
export default function Drafts() {
  const navigate = useNavigate();
  const [items, setItems] = useState<Draft[] | null>(null);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let cancelled = false;
    async function load() {
      const fail = (m: string) => { if (!cancelled) { setErrorMessage(m); setItems([]); } };
      const { data: sess, error: sessError } = await supabase.auth.getSession();
      if (sessError) return fail(sessError.message);
      const email = sess.session?.user.email?.trim().toLowerCase();
      if (!email) return navigate("/auth", { replace: true });

      const { data: me, error: meError } = await supabase
        .from("Users").select("Username").eq("email", email).maybeSingle();
      if (meError) return fail(meError.message);
      if (!me) return navigate("/profile", { replace: true });

      const [cardsRes, sentRes] = await Promise.all([
        supabase.from("postcard").select("Post_ID, Country, text, STP_ID, IMG_ID").eq("Username", me.Username).order("Post_ID", { ascending: false }),
        supabase.from("send").select("post_id").eq("s_usr", me.Username),
      ]);
      if (cardsRes.error) return fail(cardsRes.error.message);
      if (sentRes.error) return fail(sentRes.error.message);

      const sentIds = new Set((sentRes.data ?? []).map((r) => r.post_id as number));
      const unsent = (cardsRes.data ?? []).filter((c) => !sentIds.has(c.Post_ID as number));

      const stpIds = [...new Set(unsent.map((c) => c.STP_ID).filter((v) => v != null))] as number[];
      const imgIds = [...new Set(unsent.map((c) => c.IMG_ID).filter((v) => v != null))] as number[];
      const [stampRes, imageRes] = await Promise.all([
        stpIds.length ? supabase.from("stamp").select("STP_ID, country, File").in("STP_ID", stpIds) : Promise.resolve({ data: [], error: null }),
        imgIds.length ? supabase.from("image").select("IMG_ID, country, File").in("IMG_ID", imgIds) : Promise.resolve({ data: [], error: null }),
      ]);
      if (stampRes.error) return fail(stampRes.error.message);
      if (imageRes.error) return fail(imageRes.error.message);
      const stamps = new Map(((stampRes.data ?? []) as Stamp[]).map((s) => [s.STP_ID, s]));
      const images = new Map(((imageRes.data ?? []) as BgImage[]).map((i) => [i.IMG_ID, i]));

      if (cancelled) return;
      setItems(unsent.map((c) => ({
        postId: c.Post_ID as number,
        receiver: localStorage.getItem(`draftReceiver:${c.Post_ID}`),
        country: c.Country as string,
        text: (c.text as string) ?? "",
        stamp: stamps.get(c.STP_ID as number) ?? null,
        image: images.get(c.IMG_ID as number) ?? null,
      })));
    }
    load();
    return () => { cancelled = true; };
  }, [navigate]);

  function resume(d: Draft) {
    navigate("/postcard/edit", { state: { draft: { postId: d.postId, text: d.text, stamp: d.stamp, image: d.image, receiver: d.receiver ?? undefined } } });
  }

  return (
    <div className="history">
      <div className="history-inner">
        <Link className="history-back" to="/home" aria-label="Back to home">&lt;=</Link>
        <h1 className="history-title">Temporary Save</h1>

        {errorMessage && <p className="history-msg error" role="alert">{errorMessage}</p>}
        {items === null && !errorMessage && <p className="history-msg">Loading…</p>}
        {items !== null && items.length === 0 && !errorMessage && <p className="history-msg">You have no unsent postcards.</p>}

        <div className="history-grid">
          {(items ?? []).map((d) => (
            <button type="button" className="history-card" key={d.postId} onClick={() => resume(d)}>
              <span className="history-thumb">
                {d.image ? <img src={imageUrl(d.image.File)} alt="" loading="lazy" /> : <span>Postcard</span>}
              </span>
              <span className="history-meta">
                <strong>{d.text.slice(0, 30) || "(no text)"}</strong>
                <small>{[d.receiver && `To ${d.receiver}`, d.country, `#${d.postId}`].filter(Boolean).join(" · ")}</small>
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
