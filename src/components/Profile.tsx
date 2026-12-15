import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { img } from "../siteImage";
import { COUNTRIES, GENDERS, LANGUAGES } from "../data/options";
import { supabase } from "../supabaseClient";


export default function Profile() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [age, setAge] = useState("");
  const [country, setCountry] = useState("");
  const [language, setLanguage] = useState("");
  const [gender, setGender] = useState("");
  const [bio, setBio] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [loading, setLoading] = useState(false);

  // 必須先登入；已經建立過個人資料的人不用再填
  useEffect(() => {
    async function check() {
      const { data, error } = await supabase.auth.getSession();
      if (error) {
        setErrorMessage(error.message);
        return;
      }
      const userEmail = data.session?.user.email?.trim().toLowerCase();
      if (!userEmail) {
        navigate("/auth", { replace: true });
        return;
      }
      setEmail(userEmail);

      const { data: existing, error: lookupError } = await supabase
        .from("Users")
        .select("Username")
        .eq("email", userEmail)
        .maybeSingle();
      if (lookupError) {
        setErrorMessage(lookupError.message);
        return;
      }
      if (existing) navigate("/interests", { replace: true });
    }
    check();
  }, [navigate]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMessage("");

    const trimmedName = name.trim();
    const ageNumber = Number(age);
    if (!trimmedName) return setErrorMessage("Please enter your name.");
    if (!Number.isInteger(ageNumber) || ageNumber < 1 || ageNumber > 120)
      return setErrorMessage("Please enter a valid age (1-120).");
    if (!country) return setErrorMessage("Please choose your country.");
    if(!bio) return setErrorMessage("Please enter your bio.");
    if (!language) return setErrorMessage("Please choose your language.");
    if (!gender) return setErrorMessage("Please choose your gender.");

    setLoading(true);

    // 目前 Username 直接使用 name（Profile 頁沒有另外的 username 欄位）
    const { data: taken, error: takenError } = await supabase
      .from("Users")
      .select("Username")
      .eq("Username", trimmedName)
      .maybeSingle();
    if (takenError) {
      setLoading(false);
      return setErrorMessage(takenError.message);
    }
    if (taken) {
      setLoading(false);
      return setErrorMessage("That name is already taken. Please choose another.");
    }

    const { error } = await supabase.from("Users").insert({
      Username: trimmedName,
      name: trimmedName,
      age: ageNumber,
      location: country,
      language,
      gender,
      email,
      bio,
      last_active: new Date().toISOString(),
    });
    // 23505 = unique 衝突；若是 email 已經有資料，代表這個帳號早就填過了，直接往下一頁
    if (error && !(error.code === "23505" && error.message.includes("email"))) {
      setLoading(false);
      setErrorMessage(error.message);
      return;
    }

    // Interests 頁會用 email 重新讀這一列；先確認讀得到，否則會被送回 Profile 變成無限循環
    const { data: saved, error: verifyError } = await supabase
      .from("Users")
      .select("Username")
      .eq("email", email)
      .maybeSingle();
    setLoading(false);
    if (verifyError) {
      setErrorMessage(verifyError.message);
      return;
    }
    if (!saved) {
      setErrorMessage(
        "Your profile was saved, but it can't be read back (check the SELECT policy on the Users table, see supabase/users_policies.sql)."
      );
      return;
    }
    navigate("/interests");
  }

  return (
    <div className="auth">
      <div className="auth-photo" style={{ backgroundImage: `url('${img("profile-bg.jpg")}')`, backgroundPosition: "80% center" }} />

      <div className="auth-pane">
        <h1 style={{ margin: 0 }}>
          <img className="auth-title" src={img("my-profile.png")} alt="My Profile" style={{ width: "56.5cqw" }} />
        </h1>

        <form className="profile-form" onSubmit={handleSubmit} noValidate>
          <p className="profile-line">
            My name is
            <input
              className="profile-input w-name"
              aria-label="Name"
              maxLength={15}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            , and I'm
            <input
              className="profile-input w-age"
              aria-label="Age"
              inputMode="numeric"
              maxLength={3}
              value={age}
              onChange={(e) => setAge(e.target.value.replace(/\D/g, ""))}
            />
            years old.
          </p>

          <p className="profile-line">
            I live in
            <select
              className="profile-input w-country"
              aria-label="Country"
              title={country}
              value={country}
              onChange={(e) => setCountry(e.target.value)}
            >
              <option value="" />
              {COUNTRIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            , and I speak
            <select
              className="profile-input w-language"
              aria-label="Language"
              title={language}
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
            >
              <option value="" />
              {LANGUAGES.map((l) => (
                <option key={l} value={l}>{l}</option>
              ))}
            </select>
            .
          </p>
          <p className="profile-line">
            Gender:
            <select
              className="profile-input w-gender"
              aria-label="Gender"
              value={gender}
              onChange={(e) => setGender(e.target.value)}
            >
              <option value="" />
              {GENDERS.map((g) => (
                <option key={g} value={g}>{g}</option>
              ))}
            </select>
          </p>
          <div className="profile-line bio-line">
            <label htmlFor="bio">Bio:</label>
            <textarea
              id="bio"
              className="bio-input"
              rows={2}
              maxLength={500}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
            />
          </div>

          {errorMessage && <p className="auth-error" role="alert">{errorMessage}</p>}

          <div className="profile-footer">
            <button type="submit" disabled={loading}>
              <img src={img("next.png")} alt="Next" style={{ width: "14.8cqw" }} />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
