import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { COUNTRIES, GENDERS, LANGUAGES } from "../data/options";
import { supabase } from "../supabaseClient";

type UserRow = {
  Username: string;
  name: string | null;
  age: number | null;
  location: string | null;
  language: string | null;
  gender: string | null;
  bio: string | null;
};

type FormState = {
  name: string;
  gender: string;
  country: string;
  age: string;
  language: string;
  bio: string;
};

function rowToForm(row: UserRow): FormState {
  return {
    name: row.name ?? row.Username ?? "",
    gender: row.gender ?? "",
    country: row.location ?? "",
    age: row.age != null ? String(row.age) : "",
    language: row.language ?? "",
    bio: row.bio ?? "",
  };
}

function AvatarIllustration() {
  return (
    <svg
      className="my-profile-avatar-svg"
      viewBox="0 0 120 120"
      fill="none"
      aria-hidden="true"
    >
      <circle cx="60" cy="44" r="18" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
      <path
        d="M27 104c4-20 18-30 33-30s29 10 33 30"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="M24 30c3-4 7-5 10-2M93 28c4-2 7 1 6 5M86 58l5-2M28 58l-4-2"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        opacity="0.55"
      />
    </svg>
  );
}

export default function MyProfile() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [profile, setProfile] = useState<UserRow | null>(null);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<FormState>({
    name: "",
    gender: "",
    country: "",
    age: "",
    language: "",
    bio: "",
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let cancelled = false;
    async function load() {
      const { data: sess, error: sessError } = await supabase.auth.getSession();
      if (cancelled) return;
      if (sessError) {
        setLoading(false);
        return setErrorMessage(sessError.message);
      }
      const userEmail = sess.session?.user.email?.trim().toLowerCase();
      if (!userEmail) return navigate("/auth", { replace: true });
      setEmail(userEmail);

      const { data, error } = await supabase
        .from("Users")
        .select("Username, name, age, location, language, gender, bio")
        .eq("email", userEmail)
        .maybeSingle();
      if (cancelled) return;
      setLoading(false);
      if (error) return setErrorMessage(error.message);
      if (!data) return navigate("/profile", { replace: true });

      const row = data as UserRow;
      setProfile(row);
      setForm(rowToForm(row));
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [navigate]);

  function startEdit() {
    if (!profile) return;
    setForm(rowToForm(profile));
    setErrorMessage("");
    setNotice("");
    setEditing(true);
  }

  function cancelEdit() {
    if (profile) setForm(rowToForm(profile));
    setErrorMessage("");
    setEditing(false);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!profile) return;
    setErrorMessage("");
    setNotice("");

    const trimmedName = form.name.trim();
    const ageNumber = Number(form.age);
    if (!trimmedName) return setErrorMessage("Please enter your name.");
    if (!Number.isInteger(ageNumber) || ageNumber < 1 || ageNumber > 120) {
      return setErrorMessage("Please enter a valid age (1–120).");
    }
    if (!form.gender) return setErrorMessage("Please choose your gender.");
    if (!form.country) return setErrorMessage("Please choose your country.");
    if (!form.language) return setErrorMessage("Please choose your language.");
    if (!form.bio.trim()) return setErrorMessage("Please enter your bio.");

    setSaving(true);
    const { data, error } = await supabase
      .from("Users")
      .update({
        name: trimmedName,
        age: ageNumber,
        location: form.country,
        language: form.language,
        gender: form.gender,
        bio: form.bio.trim(),
        last_active: new Date().toISOString(),
      })
      .eq("email", email)
      .select("Username, name, age, location, language, gender, bio")
      .maybeSingle();
    setSaving(false);

    if (error) return setErrorMessage(error.message);
    if (!data) {
      return setErrorMessage(
        "Unable to save changes (check the UPDATE policy on the Users table, see supabase/users_policies.sql)."
      );
    }

    const updated = data as UserRow;
    setProfile(updated);
    setForm(rowToForm(updated));
    setEditing(false);
    setNotice("Profile updated.");
  }

  async function handleLogout() {
    setErrorMessage("");
    setLoggingOut(true);
    const { error } = await supabase.auth.signOut();
    setLoggingOut(false);
    if (error) return setErrorMessage(error.message);
    navigate("/auth", { replace: true });
  }

  const displayName =profile?.name || profile?.Username || "—";

  return (
    <main className="my-profile">
      <div className="my-profile-inner">
        <header className="my-profile-top">
          <Link className="my-profile-btn" to="/home">
            Back
          </Link>
          <button
            type="button"
            className="my-profile-btn"
            onClick={handleLogout}
            disabled={loggingOut}
          >
            {loggingOut ? "Logging out…" : "Log out"}
          </button>
        </header>

        {loading && <p className="my-profile-status">Loading…</p>}
        {!loading && errorMessage && !editing && (
          <p className="my-profile-status error" role="alert">
            {errorMessage}
          </p>
        )}

        {!loading && profile && (
          <form className="my-profile-board" onSubmit={handleSave} noValidate>
            <section className="my-profile-left" aria-label="Basic information">
              <div className="my-profile-avatar">
                <AvatarIllustration />
              </div>

              {editing ? (
                <input
                  className="my-profile-name-input"
                  aria-label="Name"
                  maxLength={15}
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              ) : (
                <h1 className="my-profile-name">{displayName}</h1>
              )}

              <dl className="my-profile-meta">
                <div className="my-profile-row">
                  <dt>Gender</dt>
                  <dd>
                    {editing ? (
                      <select
                        className="my-profile-input"
                        aria-label="Gender"
                        value={form.gender}
                        onChange={(e) => setForm({ ...form, gender: e.target.value })}
                      >
                        <option value="" />
                        {GENDERS.map((g) => (
                          <option key={g} value={g}>
                            {g}
                          </option>
                        ))}
                      </select>
                    ) : (
                      profile.gender || "—"
                    )}
                  </dd>
                </div>

                <div className="my-profile-row">
                  <dt>Country</dt>
                  <dd>
                    {editing ? (
                      <select
                        className="my-profile-input"
                        aria-label="Country"
                        value={form.country}
                        onChange={(e) => setForm({ ...form, country: e.target.value })}
                      >
                        <option value="" />
                        {COUNTRIES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    ) : (
                      profile.location || "—"
                    )}
                  </dd>
                </div>

                <div className="my-profile-row">
                  <dt>Age</dt>
                  <dd>
                    {editing ? (
                      <input
                        className="my-profile-input"
                        aria-label="Age"
                        inputMode="numeric"
                        maxLength={3}
                        value={form.age}
                        onChange={(e) =>
                          setForm({ ...form, age: e.target.value.replace(/\D/g, "") })
                        }
                      />
                    ) : (
                      profile.age ?? "—"
                    )}
                  </dd>
                </div>

                <div className="my-profile-row">
                  <dt>Language</dt>
                  <dd>
                    {editing ? (
                      <select
                        className="my-profile-input"
                        aria-label="Language"
                        value={form.language}
                        onChange={(e) => setForm({ ...form, language: e.target.value })}
                      >
                        <option value="" />
                        {LANGUAGES.map((l) => (
                          <option key={l} value={l}>
                            {l}
                          </option>
                        ))}
                      </select>
                    ) : (
                      profile.language || "—"
                    )}
                  </dd>
                </div>
              </dl>
            </section>

            <div className="my-profile-divider" aria-hidden="true" />

            <section className="my-profile-right" aria-label="Bio">
              <h2 className="my-profile-bio-label">Bio</h2>

              {editing ? (
                <textarea
                  className="my-profile-bio-input"
                  aria-label="Bio"
                  rows={7}
                  maxLength={500}
                  value={form.bio}
                  onChange={(e) => setForm({ ...form, bio: e.target.value })}
                />
              ) : (
                <p className="my-profile-bio-text">{profile.bio || "No bio yet."}</p>
              )}

              {editing && errorMessage && (
                <p className="my-profile-msg error" role="alert">
                  {errorMessage}
                </p>
              )}
              {!editing && notice && (
                <p className="my-profile-msg ok" role="status">
                  {notice}
                </p>
              )}

              <div className="my-profile-actions">
                {editing ? (
                  <>
                    <button
                      type="button"
                      className="my-profile-btn"
                      onClick={cancelEdit}
                      disabled={saving}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="my-profile-btn primary"
                      disabled={saving}
                    >
                      {saving ? "Saving…" : "Save"}
                    </button>
                  </>
                ) : (
                  <button type="button" className="my-profile-btn" onClick={startEdit}>
                    Edit
                  </button>
                )}
              </div>
            </section>
          </form>
        )}
      </div>
    </main>
  );
}
