import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";

import { img } from "../siteImage";
import { supabase } from "../supabaseClient";

const STAMP_BUCKET = "Stamps"; // same buckets the admin dashboard uploads to
const IMAGE_BUCKET = "Images";

interface Stamp { STP_ID: number; country: string; File: string }
interface BgImage { IMG_ID: number; country: string; File: string }

const stampUrl = (file: string) => supabase.storage.from(STAMP_BUCKET).getPublicUrl(file).data.publicUrl;

const imageUrl = (file: string) => supabase.storage.from(IMAGE_BUCKET).getPublicUrl(file).data.publicUrl;

const MAX_TEXT = 2500; // POSTCARD.Text VARCHAR(2500)
const POSTCARD_IMAGE = "postcard-editor.png"; // slot in Admin → Site images

export default function PostcardEditor() {
  const navigate = useNavigate();
  // When coming back from the review page, restore the draft
  const navState = useLocation().state as {
    receiver?: string; // chosen on /home via "Write"
    draft?: { postId?: number; text: string; stamp: Stamp | null; image: BgImage | null; receiver?: string };
  } | null;
  const draft = navState?.draft;
  const receiver = navState?.receiver ?? draft?.receiver;
  const existingPostId = draft?.postId; // set when editing an already-saved postcard (no new row)
  const [text, setText] = useState(draft?.text ?? "");
  const [imgFailed, setImgFailed] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [flipped, setFlipped] = useState(false);
  const [stamps, setStamps] = useState<Stamp[]>([]);
  const [location, setLocation] = useState("");
  const [stampError, setStampError] = useState("");
  const [stampLoading, setStampLoading] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [selected, setSelected] = useState<Stamp | null>(draft?.stamp ?? null);
  const [sheetMode, setSheetMode] = useState<"stamp" | "image">("stamp");
  const [images, setImages] = useState<BgImage[]>([]);
  const [selectedImage, setSelectedImage] = useState<BgImage | null>(draft?.image ?? null);

  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function save() {
    setSaving(true);
    setSaveMsg(null);
    const fail = (m: string) => { setSaving(false); setSaveMsg({ ok: false, text: m }); };
    const { data: sess, error: sessError } = await supabase.auth.getSession();
    if (sessError) return fail(sessError.message);
    const email = sess.session?.user.email?.trim().toLowerCase();
    if (!email) return fail("Please sign in to save.");

    const { data: user, error: userError } = await supabase
      .from("Users").select("Username, name, location").eq("email", email).maybeSingle();
    if (userError) return fail(userError.message);
    if (!user?.Username) return fail("Could not find your user profile.");

    const args = {
      p_username: user.Username,
      p_img_id: selectedImage?.IMG_ID ?? null,
      p_stp_id: selected?.STP_ID ?? null,
      p_text: text,
      p_country: selected?.country ?? selectedImage?.country ?? user.location ?? "",
    };
    // Already saved before: update that row; otherwise insert a new one
    const { data, error } = existingPostId
      ? await supabase.rpc("update_postcard", { p_post_id: existingPostId, ...args })
      : await supabase.rpc("create_postcard", args);
    if (error) return fail(error.message);
    setSaving(false);
    // The schema has no receiver column for unsent postcards, so remember it on this device
    if (receiver) localStorage.setItem(`draftReceiver:${data}`, receiver);
    navigate("/postcard/review", {
      state: {
        postId: data as number,
        text,
        stamp: selected,
        image: selectedImage,
        receiver,
        senderUsername: user.Username,
        senderName: user.name ?? user.Username,
      },
    });
  }

  const openSheet = (mode: "stamp" | "image") => {
    if (sheetOpen && sheetMode === mode) return setSheetOpen(false);
    setSheetMode(mode);
    setSheetOpen(true);
  };

  // Load stamps for the signed-in user's location (Users.location) the first time the sheet opens
  useEffect(() => {
    if (!sheetOpen || loaded) return;
    async function loadStamps() {
      setStampLoading(true);
      setStampError("");
      const { data: sess, error: sessError } = await supabase.auth.getSession();
      if (sessError) { setStampLoading(false); return setStampError(sessError.message); }
      const email = sess.session?.user.email?.trim().toLowerCase();
      if (!email) { setStampLoading(false); return setStampError("Please sign in to see stamps."); }

      const { data: user, error: userError } = await supabase
        .from("Users").select("location").eq("email", email).maybeSingle();
      if (userError) { setStampLoading(false); return setStampError(userError.message); }
      const loc = (user?.location as string | undefined) ?? "";
      setLocation(loc);
      if (!loc) { setStampLoading(false); setLoaded(true); return; }

      const [stampRes, imageRes] = await Promise.all([
        supabase.from("stamp").select("STP_ID, country, File").eq("country", loc).order("STP_ID", { ascending: false }),
        supabase.from("image").select("IMG_ID, country, File").eq("country", loc).order("IMG_ID", { ascending: false }),
      ]);
      setStampLoading(false);
      if (stampRes.error) return setStampError(stampRes.error.message);
      if (imageRes.error) return setStampError(imageRes.error.message);
      setStamps((stampRes.data ?? []) as Stamp[]);
      setImages((imageRes.data ?? []) as BgImage[]);
      setLoaded(true);
    }
    loadStamps();
  }, [sheetOpen, loaded]);

  const isStamp = sheetMode === "stamp";
  const items = isStamp ? stamps : images;

  return (
    <main className={`editor${sheetOpen ? " sheet-open" : ""}`}>
      <aside className="stamp-sheet" aria-hidden={!sheetOpen}>
        <div className="stamp-sheet-inner">
          <div className="stamp-sheet-head">
            <h2>{isStamp ? "Stamps" : "Images"}{location ? ` · ${location}` : ""}</h2>
            <button type="button" onClick={() => setSheetOpen(false)} aria-label="Close sheet">×</button>
          </div>
          {stampLoading && <p>Loading…</p>}
          {stampError && <p role="alert" className="stamp-error">{stampError}</p>}
          {loaded && !stampError && !location && <p>Set your location in your profile to see {isStamp ? "stamps" : "images"}.</p>}
          {loaded && !stampError && location && items.length === 0 && <p>No {isStamp ? "stamps" : "images"} available for {location} yet.</p>}
          <div className="stamp-grid">
            {isStamp
              ? stamps.map((st) => (
                  <button
                    type="button"
                    key={st.STP_ID}
                    className={`stamp-option${selected?.STP_ID === st.STP_ID ? " on" : ""}`}
                    onClick={() => setSelected(selected?.STP_ID === st.STP_ID ? null : st)}
                    tabIndex={sheetOpen ? 0 : -1}
                  >
                    <img src={stampUrl(st.File)} alt={`Stamp ${st.STP_ID}`} loading="lazy" />
                  </button>
                ))
              : images.map((im) => (
                  <button
                    type="button"
                    key={im.IMG_ID}
                    className={`stamp-option image-option${selectedImage?.IMG_ID === im.IMG_ID ? " on" : ""}`}
                    onClick={() => setSelectedImage(selectedImage?.IMG_ID === im.IMG_ID ? null : im)}
                    tabIndex={sheetOpen ? 0 : -1}
                  >
                    <img src={imageUrl(im.File)} alt={`Image ${im.IMG_ID}`} loading="lazy" />
                  </button>
                ))}
          </div>
        </div>
      </aside>

      <div className="editor-main">
      <div className="postcard-wrap">
      <div className={`postcard-flip${flipped ? " flipped" : ""}`}>
      <div className="postcard-flipper">
      <div className="postcard postcard-face">
        {/* Postcard image from the site-images bucket (set in Admin → Site images) */}
        <div className="postcard-image">
          {!imgFailed ? (
            <img src={img(POSTCARD_IMAGE)} alt="Postcard" onError={() => setImgFailed(true)} />
          ) : (
            <span>Postcard image (not uploaded yet)</span>
          )}
        </div>

        {/* Stamp placeholder (STAMP), top-right corner */}
        <div className={`postcard-stamp${selected ? " filled" : ""}`} aria-label="Stamp">
          {selected && <img src={stampUrl(selected.File)} alt="Selected stamp" />}
          <button type="button" onClick={() => openSheet("stamp")}>
            {selected ? "Change" : "Click to add"}
          </button>
        </div>

        {/* Message typed directly onto the postcard */}
        <textarea
          className="postcard-text"
          value={text}
          maxLength={MAX_TEXT}
          placeholder="Write your message here…"
          onChange={(e) => setText(e.target.value)}
        />
      </div>

      {/* Back of the postcard (image placeholder, same size as the front) */}
      <div className={`postcard postcard-face postcard-back${selectedImage ? " has-image" : ""}`} aria-hidden={!flipped}>
        {selectedImage && <img className="postcard-back-img" src={imageUrl(selectedImage.File)} alt="Selected postcard background" />}
        <button className="back-image-button" type="button" onClick={() => openSheet("image")}>
          {selectedImage ? "Change" : "Click to add"}
        </button>
      </div>
      </div>
      </div>

      <div className="postcard-actions">
        <button type="button" onClick={() => {
          const nextFlipped = !flipped;
          setFlipped(nextFlipped);
          // If the side sheet is open, show the matching field: image on the back, stamp on the front
          if (sheetOpen) setSheetMode(nextFlipped ? "image" : "stamp");
        }}>Flip</button>
        <button type="button" className="save-button" onClick={save} disabled={saving} aria-busy={saving}>
          {saving && <span className="spinner" aria-hidden="true" />}
          {saving ? "Saving…" : "Save"}
        </button>
      </div>
      {saveMsg && <p role={saveMsg.ok ? "status" : "alert"} className={saveMsg.ok ? "save-ok" : "stamp-error"}>{saveMsg.text}</p>}
      </div>

      <p className="editor-count">
        {text.length} / {MAX_TEXT}
      </p>
      </div>
    </main>
  );
}
