import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "../supabaseClient";

type Tab = "send" | "receive";

type Item = {
  postId: number;
  from: string;
  to: string;
  // postcard 那一列：若資料庫沒有開放讀取（RLS），這裡會是 null
  card: { country: string; text: string; date: string | null; createdAt: string; file: string | null } | null;
};

// 圖片放在 Storage 的 Images bucket（由後台上傳），image.File 存的是 bucket 內的路徑
const IMAGE_BUCKET = "Images";
const imageUrl = (file: string) => supabase.storage.from(IMAGE_BUCKET).getPublicUrl(file).data.publicUrl;

type Row = {
  post_id: number;
  s_usr: string;
  r_usr: string;
  postcard: {
    Country: string;
    text: string;
    date: string | null;
    created_at: string;
    image: { File: string } | null;
  } | null;
};

export default function History() {
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [tab, setTab] = useState<Tab>("receive");
  const [items, setItems] = useState<Item[] | null>(null); // null = 載入中
  const [open, setOpen] = useState<Item | null>(null);
  const [errorMessage, setErrorMessage] = useState("");

  // 1. 確認登入，並取得自己的 Username
  useEffect(() => {
    async function whoAmI() {
      const { data, error } = await supabase.auth.getSession();
      if (error) return setErrorMessage(error.message);
      const email = data.session?.user.email?.trim().toLowerCase();
      if (!email) return navigate("/auth", { replace: true });

      const { data: me, error: meError } = await supabase
        .from("Users")
        .select("Username")
        .eq("email", email)
        .maybeSingle();
      if (meError) return setErrorMessage(meError.message);
      if (!me) return navigate("/profile", { replace: true });
      setUsername(me.Username as string);
    }
    whoAmI();
  }, [navigate]);

  // 2. 切換 send / receive 時重新讀取
  useEffect(() => {
    if (!username) return;
    let cancelled = false;
    async function load() {
      setItems(null);
      setErrorMessage("");
      const mine = tab === "send" ? "s_usr" : "r_usr";
      const { data, error } = await supabase
        .from("send")
        .select("post_id, s_usr, r_usr, postcard(Country, text, date, created_at, image(File))")
        .eq(mine, username)
        .order("post_id", { ascending: false })
        .returns<Row[]>();
      if (cancelled) return;
      if (error) {
        setItems([]);
        return setErrorMessage(error.message);
      }
      setItems(
        (data ?? []).map((r) => ({
          postId: r.post_id,
          from: r.s_usr,
          to: r.r_usr,
          card: r.postcard && {
            country: r.postcard.Country,
            text: r.postcard.text,
            date: r.postcard.date,
            createdAt: r.postcard.created_at,
            file: r.postcard.image?.File ?? null,
          },
        }))
      );
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [username, tab]);

  const dateOf = (i: Item) => (i.card ? (i.card.date ?? i.card.createdAt).slice(0, 10) : "");
  const hidden = items !== null && items.length > 0 && items.every((i) => i.card === null);

  return (
    <div className="history">
      <div className="history-inner">
        <Link className="history-back" to="/home" aria-label="Back to home">&lt;=</Link>
        <h1 className="history-title">History Gallery</h1>

        <div className="history-tabs" role="tablist">
          <button type="button" role="tab" aria-selected={tab === "send"} className={tab === "send" ? "on" : ""} onClick={() => setTab("send")}>
            send
          </button>
          <button type="button" role="tab" aria-selected={tab === "receive"} className={tab === "receive" ? "on" : ""} onClick={() => setTab("receive")}>
            receive
          </button>
        </div>

        {errorMessage && <p className="history-msg error" role="alert">{errorMessage}</p>}
        {items === null && !errorMessage && <p className="history-msg">Loading…</p>}
        {items !== null && items.length === 0 && !errorMessage && (
          <p className="history-msg">{tab === "send" ? "You haven't sent any postcards yet." : "You haven't received any postcards yet."}</p>
        )}
        {hidden && (
          <p className="history-msg error">
            The postcards exist, but the database does not let you read their content yet (see supabase/postcard_history_policy.sql).
          </p>
        )}

        <div className="history-grid">
          {(items ?? []).map((i) => (
            <button type="button" className="history-card" key={i.postId} onClick={() => setOpen(i)}>
              <span className="history-thumb">
                {i.card?.file ? <img src={imageUrl(i.card.file)} alt="" loading="lazy" /> : <span>Postcard</span>}
              </span>
              <span className="history-meta">
                <strong>{tab === "send" ? `To ${i.to}` : `From ${i.from}`}</strong>
                <small>{[i.card?.country, dateOf(i)].filter(Boolean).join(" · ")}</small>
              </span>
            </button>
          ))}
        </div>
      </div>

      {open && (
        <div className="history-modal" role="dialog" aria-modal="true" onClick={() => setOpen(null)}>
          <div className="history-sheet" onClick={(e) => e.stopPropagation()}>
            {open.card?.file && <img src={imageUrl(open.card.file)} alt="" />}
            <p className="history-sheet-head">
              From <strong>{open.from}</strong> to <strong>{open.to}</strong>
              {open.card && <> · {open.card.country} · {dateOf(open)}</>}
            </p>
            <p className="history-sheet-text">{open.card ? open.card.text : "The content of this postcard is not available."}</p>
            <div className="history-sheet-actions">
              {tab === "receive" && open.to === username && (
                <button
                  type="button"
                  className="history-reply"
                  onClick={() => navigate("/postcard/edit", { state: { receiver: open.from } })}
                >
                  Reply
                </button>
              )}
              <button type="button" onClick={() => setOpen(null)}>Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
