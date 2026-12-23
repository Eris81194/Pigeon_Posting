import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";

import { img } from "../siteImage";
import { supabase } from "../supabaseClient";

const STAMP_BUCKET = "Stamps";
const stampUrl = (file: string) => supabase.storage.from(STAMP_BUCKET).getPublicUrl(file).data.publicUrl;
const imageUrl = (file: string) => supabase.storage.from("Images").getPublicUrl(file).data.publicUrl;

export interface ReviewState {
  postId: number;
  text: string;
  stamp: { STP_ID: number; country: string; File: string } | null;
  image: { IMG_ID: number; country: string; File: string } | null;
  receiver?: string;
  senderUsername: string;
  senderName: string;
}

interface Receiver { Username: string; name: string | null; location: string | null }

export default function PostcardReview() {
  const navigate = useNavigate();
  const state = useLocation().state as ReviewState | null;

  const [receiver, setReceiver] = useState<Receiver | null>(
    state?.receiver ? { Username: state.receiver, name: null, location: null } : null,
  );
  const [lookupMsg, setLookupMsg] = useState("");
  const [sending, setSending] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [sent, setSent] = useState(false);
  const [flipped, setFlipped] = useState(false);
  const [flying, setFlying] = useState(false);
  const [sentTo, setSentTo] = useState<{ to: string; country?: string } | null>(null);

  // Pigeon flies across the screen, then continue to /sent
  useEffect(() => {
    if (!flying || !sentTo) return;
    const t = setTimeout(() => navigate("/sent", { state: sentTo }), 2500);
    return () => clearTimeout(t);
  }, [flying, sentTo, navigate]);

  // Date from the device clock
  const today = new Date().toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" });

  // Receiver chosen on /home: look up automatically
  useEffect(() => {
    if (state?.receiver) lookupReceiver(state.receiver);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!state) {
    return (
      <main className="review">
        <p>No postcard to review. Please write and save one first.</p>
        <button type="button" onClick={() => navigate("/postcard/edit")}>Go to editor</button>
      </main>
    );
  }

  async function lookupReceiver(username: string) {
    const { data, error } = await supabase
      .from("Users").select("Username, name, location").eq("Username", username).maybeSingle();
    if (error) return setLookupMsg(error.message);
    if (!data) return setLookupMsg(`Could not load details for "${username}" (no row returned; check the Users read policy).`);
    setReceiver(data as Receiver);
  }

  async function send() {
    if (!state || !receiver) return;
    setSending(true);
    setMsg(null);
    const { data, error } = await supabase.rpc("send_postcard", {
      p_post_id: state.postId,
      p_sender: state.senderUsername,
      p_receiver: receiver.Username,
    });
    setSending(false);
    if (error) return setMsg({ ok: false, text: error.message });
    localStorage.removeItem(`draftReceiver:${state.postId}`);
    setSent(true);
    setSentTo({ to: receiver.Username, country: state.stamp?.country ?? state.image?.country });
    setFlying(true);
  }

  function backToEdit() {
    navigate("/postcard/edit", { state: { draft: { postId: state!.postId, text: state!.text, stamp: state!.stamp, image: state!.image, receiver: state!.receiver } } });
  }

  return (
    <main className={`review${flying ? " review-leaving" : ""}`}>
      {flying && (
        <div className="pigeon-fly" aria-hidden="true">
          <img src={img("send-pigeon.png")} alt="" />
        </div>
      )}
      {!state.receiver && <p role="alert" className="stamp-error">No receiver selected. Go to Home and press Write on a person.</p>}
      {lookupMsg && <p role="alert" className="stamp-error">{lookupMsg}</p>}

      <div className={`postcard-flip review-card${flipped ? " flipped" : ""}`}>
        <div className="postcard-flipper">
          <div className="postcard postcard-face" aria-hidden={flipped}>
            <div className="postcard-image">
              <img src={img("postcard-editor.png")} alt="" />
            </div>
            {state.stamp && (
              <div className="postcard-stamp filled">
                <img src={stampUrl(state.stamp.File)} alt="Stamp" />
              </div>
            )}
            <div className="review-text">{state.text}</div>
            <div className="review-field review-to">{receiver?.name || receiver?.Username || ""}</div>
            <div className="review-field review-from">{state.senderName || state.senderUsername}</div>
            <div className="review-field review-addr">{receiver?.location || ""}</div>
            <div className="review-field review-date">{today}</div>
          </div>
          <div className="postcard postcard-face postcard-back" aria-hidden={!flipped}>
            {state.image && <img className="postcard-back-img" src={imageUrl(state.image.File)} alt="Postcard back" />}
          </div>
        </div>
        <button type="button" className="review-flip-button" onClick={() => setFlipped((f) => !f)} aria-label="Flip postcard" title="Flip">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M3 12a9 9 0 0 1 15.5-6.2L21 8" />
            <path d="M21 3v5h-5" />
            <path d="M21 12a9 9 0 0 1-15.5 6.2L3 16" />
            <path d="M3 21v-5h5" />
          </svg>
        </button>
      </div>

      <div className="review-actions">
        <button type="button" onClick={sent ? () => navigate("/home") : backToEdit}>
          {sent ? "Done" : "Back to edit"}
        </button>
        <button type="button" onClick={() => navigate("/drafts")} disabled={sent}>
          Temporary Save
        </button>
        <button type="button" className="save-button" onClick={send} disabled={!receiver || sending || sent} aria-busy={sending}>
          {sending ? "Sending…" : "Send"}
        </button>
      </div>
      {msg && <p role={msg.ok ? "status" : "alert"} className={msg.ok ? "save-ok" : "stamp-error"}>{msg.text}</p>}
    </main>
  );
}
