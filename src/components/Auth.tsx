import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { img } from "../siteImage";
import { supabase } from "../supabaseClient";

type Mode = "in" | "up";

// 登入後至少要有幾個興趣才直接進 Home
const MIN_INTERESTS = 5;


// 各張手寫圖在右側面板中的顯示寬度（單位 cqw，對照設計稿量出）
const TITLE_WIDTH: Record<Mode, string> = { in: "31cqw", up: "32cqw" };
const SWITCH_WIDTH: Record<Mode, string> = { in: "23cqw", up: "32cqw" };

export default function Auth() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);

  function switchMode() {
    setMode(mode === "in" ? "up" : "in");
    setErrorMessage("");
    setNotice("");
    setConfirm("");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMessage("");
    setNotice("");

    const mail = email.trim();
    if (!mail || !password) {
      setErrorMessage("Please enter your email and password.");
      return;
    }
    if (mode === "up") {
      if (password.length < 6) {
        setErrorMessage("Password must be at least 6 characters.");
        return;
      }
      if (password !== confirm) {
        setErrorMessage("Passwords do not match.");
        return;
      }
    }

    setLoading(true);

    if (mode === "up") {
      const { data, error } = await supabase.auth.signUp({ email: mail, password });
      setLoading(false);
      if (error) {
        setErrorMessage(error.message);
        return;
      }
      // 專案若開啟「Confirm email」，註冊後不會有 session，要先去信箱驗證
      if (!data.session) {
        setMode("in");
        setPassword("");
        setConfirm("");
        setNotice("Check your inbox to confirm your email, then sign in.");
        return;
      }
      navigate("/profile");
      return;
    }

    const { data: signedIn, error } = await supabase.auth.signInWithPassword({ email: mail, password });
    if (error) {
      setLoading(false);
      setErrorMessage(error.message);
      return;
    }

    // 已經建立過個人資料的人直接跳過 Profile 頁（以 email 對應 Users 那一列）
    // 用 Supabase 回傳的 email（一律小寫），避免使用者輸入的大小寫和資料庫不同而查不到
    const loginEmail = (signedIn.user?.email ?? mail).trim().toLowerCase();
    const { data: profile, error: profileError } = await supabase
      .from("Users")
      .select("Username")
      .eq("email", loginEmail)
      .maybeSingle();
    if (profileError) {
      setLoading(false);
      setErrorMessage(profileError.message);
      return;
    }
    // 帳號已註冊但還沒填個人資料（沒有 Username）：回 Profile 繼續完成
    if (!profile) {
      setLoading(false);
      navigate("/profile");
      return;
    }

    // 有 Username：看已記錄的興趣數。至少 5 個 → Home；其餘（0～4 個）→ Interests 繼續選
    const { count, error: countError } = await supabase
      .from("user_interest")
      .select("inter_id", { count: "exact", head: true })
      .eq("username", profile.Username);
    setLoading(false);
    if (countError) {
      setErrorMessage(countError.message);
      return;
    }
    navigate((count ?? 0) >= MIN_INTERESTS ? "/home" : "/interests");
  }

  return (
    <div className="auth">
      <div className="auth-photo" style={{ backgroundImage: `url('${img("auth-bg.jpg")}')` }} />

      <div className="auth-pane">
        <h1 style={{ margin: 0 }}>
          <img
            className="auth-title"
            src={img(mode === "in" ? "sign-in.png" : "sign-up.png")}
            alt={mode === "in" ? "Sign In" : "Sign Up"}
            style={{ width: TITLE_WIDTH[mode] }}
          />
        </h1>

        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          <div className="auth-field">
            <label htmlFor="email">Email:</label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div className="auth-field">
            <label htmlFor="password">Password:</label>
            <input
              id="password"
              type="password"
              autoComplete={mode === "in" ? "current-password" : "new-password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          {mode === "up" && (
            <div className="auth-field">
              <label htmlFor="confirm">Confirm_Password:</label>
              <input
                id="confirm"
                type="password"
                autoComplete="new-password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
              />
            </div>
          )}

          {errorMessage && <p className="auth-error" role="alert">{errorMessage}</p>}
          {notice && <p className="auth-notice" role="status">{notice}</p>}

          <div className="auth-footer">
            <button type="button" onClick={switchMode} disabled={loading}>
              <img
                src={img(mode === "in" ? "no-account.png" : "have-account.png")}
                alt={mode === "in" ? "No account? Sign up" : "Have an account? Sign in"}
                style={{ width: SWITCH_WIDTH[mode] }}
              />
            </button>
            <span className="divider" aria-hidden="true" />
            <button type="submit" disabled={loading}>
              <img src={img("next.png")} alt="Next" style={{ width: "14.8cqw" }} />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
