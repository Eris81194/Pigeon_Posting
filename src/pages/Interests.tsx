import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "@fontsource/eb-garamond/400.css";
import "../auth.css";
import "../interests.css";
import { supabase } from "../supabaseClient";

const img = (name: string) => `${import.meta.env.BASE_URL}images/${name}`;

type Interest = { Inter_ID: number; Type: string; Name: string };

export default function Interests() {
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [items, setItems] = useState<Interest[]>([]);
  const [saved, setSaved] = useState<Set<number>>(new Set()); // 資料庫裡已經有的
  const [picked, setPicked] = useState<Set<number>>(new Set()); // 目前勾選的
  const [errorMessage, setErrorMessage] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    async function load() {
      const { data: sess, error: sessError } = await supabase.auth.getSession();
      if (sessError) return setErrorMessage(sessError.message);
      const email = sess.session?.user.email?.trim().toLowerCase();
      if (!email) return navigate("/auth", { replace: true });

      const { data: me, error: meError } = await supabase
        .from("Users")
        .select("Username")
        .eq("email", email)
        .maybeSingle();
      if (meError) return setErrorMessage(meError.message);
      if (!me) return navigate("/profile", { replace: true });
      setUsername(me.Username);

      const [all, mine] = await Promise.all([
        supabase.from("interest").select("Inter_ID, Type, Name").order("Type").order("Name"),
        supabase.from("user_interest").select("inter_id").eq("username", me.Username),
      ]);
      if (all.error) return setErrorMessage(all.error.message);
      if (mine.error) return setErrorMessage(mine.error.message);
      setItems((all.data ?? []) as Interest[]);
      const ids = new Set((mine.data ?? []).map((r) => r.inter_id as number));
      setSaved(ids);
      setPicked(new Set(ids));
    }
    load();
  }, [navigate]);

  function toggle(id: number) {
    setPicked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function handleNext() {
    setErrorMessage("");
    // 已存在的不重複寫入（user_interest 目前沒有 update / delete 的 policy，所以只新增）
    const added = [...picked].filter((id) => !saved.has(id));
    if (added.length > 0) {
      setLoading(true);
      const { error } = await supabase
        .from("user_interest")
        .insert(added.map((id) => ({ inter_id: id, username })));
      setLoading(false);
      if (error) return setErrorMessage(error.message);
    }
    navigate("/match");
  }

  const types = [...new Set(items.map((i) => i.Type))];

  return (
    <div className="auth">
      <div className="auth-photo" style={{ backgroundImage: `url('${img("profile-bg.jpg")}')`, backgroundPosition: "80% center" }} />

      <div className="auth-pane">
        <h1 className="interests-title">My Interests</h1>

        <div className="interests-body">
          {types.map((t) => (
            <section key={t}>
              <h2 className="interests-type">{t}</h2>
              <div className="interests-chips">
                {items
                  .filter((i) => i.Type === t)
                  .map((i) => {
                    const on = picked.has(i.Inter_ID);
                    const locked = saved.has(i.Inter_ID);
                    return (
                      <button
                        key={i.Inter_ID}
                        type="button"
                        className={on ? "interest-chip on" : "interest-chip"}
                        aria-pressed={on}
                        disabled={locked}
                        title={locked ? "Already saved" : undefined}
                        onClick={() => toggle(i.Inter_ID)}
                      >
                        {i.Name}
                      </button>
                    );
                  })}
              </div>
            </section>
          ))}
          {items.length === 0 && !errorMessage && <p className="interests-empty">No interests available yet.</p>}
        </div>

        {errorMessage && <p className="auth-error" role="alert">{errorMessage}</p>}

        <div className="interests-footer">
          <button type="button" onClick={handleNext} disabled={loading || !username}>
            <img src={img("next.png")} alt="Next" style={{ width: "14.8cqw" }} />
          </button>
        </div>
      </div>
    </div>
  );
}
