
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../supabaseClient";
import { img } from "../siteImage";
import "../mainpage.css";

type Recommendation = {
  username: string;
  shared_interests: string[] | null;
  bio?: string | null;
};

const fallbackNames = ["Name", "Name", "Name", "Name"];

export default function MainPage() {
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [errorMessage, setErrorMessage] = useState("");
  const [isAdmin, setIsAdmin] = useState(false);

  // list_admins() only succeeds for admins (SECURITY DEFINER check in the DB), so an
  // error here just means "not an admin" and the button stays hidden.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data: sessionData } = await supabase.auth.getSession();
      const userId = sessionData.session?.user.id;
      if (!userId) return;
      const { data, error } = await supabase.rpc("list_admins");
      if (cancelled || error) return;
      setIsAdmin(((data ?? []) as { user_id: string }[]).some((a) => a.user_id === userId));
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadRecommendations() {
      const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
      if (cancelled) return;
      if (sessionError) return setErrorMessage(sessionError.message);

      const email = sessionData.session?.user.email?.trim().toLowerCase();
      if (!email) return;

      const { data: profile, error: profileError } = await supabase
        .from("Users")
        .select("Username")
        .eq("email", email)
        .maybeSingle();
      if (cancelled) return;
      if (profileError) return setErrorMessage(profileError.message);
      if (!profile?.Username) return;

      const { data, error } = await supabase.rpc("show_recommendation", {
        p_username: profile.Username,
      });
      if (cancelled) return;
      if (error) return setErrorMessage(error.message);

      // 設計稿是 4 張卡片；想要 5 張就把 4 改回 5，並在 css 把 repeat(4, 1fr) 改成 5
      const picked = ((data ?? []) as Recommendation[]).slice(0, 4);

      let bios = new Map<string, string | null>();
      if (picked.length > 0) {
        const { data: bioRows, error: bioError } = await supabase
          .from("Users")
          .select("Username, bio")
          .in("Username", picked.map((p) => p.username));
        if (cancelled) return;
        if (bioError) return setErrorMessage(bioError.message);
        bios = new Map(
          (bioRows ?? []).map((r: { Username: string; bio: string | null }) => [r.Username, r.bio])
        );
      }

      setRecommendations(picked.map((p) => ({ ...p, bio: bios.get(p.username) ?? null })));
    }

    loadRecommendations();
    return () => {
      cancelled = true;
    };
  }, []);

  const cards: Recommendation[] =
    recommendations.length > 0
      ? recommendations
      : fallbackNames.map((name) => ({ username: name, shared_interests: null, bio: null }));

  return (
    <main className="mp-page">
      {/* ===== 上半部：導覽列 + Hero ===== */}
      <nav className="mp-nav" aria-label="User navigation">
        <Link to="/drafts">Temporary Save</Link>
        <Link to="/history">My History</Link>
        <Link to="/my-profile">My Profile</Link>
        {isAdmin && <Link to="/admin">Admin Dashboard</Link>}
      </nav>

      <section className="mp-hero" aria-labelledby="mp-title">
        <div className="mp-hero-text">
          <h1 id="mp-title">
            Pigeon
            <br />
            Posting
          </h1>
          <button
            type="button"
            className="mp-start"
            onClick={() =>
              document
                .getElementById("mp-recs-title")
                ?.scrollIntoView({ behavior: "smooth", block: "start" })
            }
          >
            Start Writing <span aria-hidden="true">-&gt;</span>
          </button>
        </div>

        <div className="mp-hero-photo">
          <img
            src={img("main-hero.jpg")}
            alt="A busy subway platform with a train passing by"
            className="mp-hero-img"
          />
        </div>
      </section>

      {/* ===== 下半部：Recommendation（上方的黑線在 css 的 border-top） ===== */}
      <section className="mp-recs" aria-labelledby="mp-recs-title">
        <h2 id="mp-recs-title">
          Recommendation
          <small className="mp-recs-hint">please choose someone to write to</small>
        </h2>
        {errorMessage && (
          <p className="mp-error" role="alert">
            {errorMessage}
          </p>
        )}

        <div className="mp-grid">
          {cards.map((person, index) => (
            <article className="mp-card" key={`${person.username}-${index}`}>
              <div className="mp-avatar" aria-hidden="true">
                <img src={img("avatar-default.png")} alt="" />
              </div>

              <h3>{person.username}</h3>

              {person.bio ? <p className="mp-bio">{person.bio}</p> : null}

              {person.shared_interests?.length ? (
                <ul className="mp-interests">
                  {person.shared_interests.map((interest) => (
                    <li key={interest}>{interest}</li>
                  ))}
                </ul>
              ) : null}

              <Link
                className="mp-write"
                to="/postcard/edit"
                state={recommendations.length > 0 ? { receiver: person.username } : undefined}
              >
                Write
              </Link>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
