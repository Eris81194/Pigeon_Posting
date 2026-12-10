import { useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../supabaseClient";

type Match = {
  username: string;
  shared_interests: string[];
};

export default function Match() {
  const [username, setUsername] = useState("");
  const [matches, setMatches] = useState<Match[] | null>(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const me = username.trim();
    if (!me) return;

    setLoading(true);
    setErrorMessage("");
    setMatches(null);

    const { data, error } = await supabase.rpc("show_recommendation", {
      p_username: me,
    });

    setLoading(false);
    if (error) {
      setErrorMessage(error.message);
      return;
    }
    setMatches((data ?? []) as Match[]);
  }

  return (
    <main style={{ maxWidth: 560, margin: "40px auto", padding: "0 16px" }}>
      <p>
        <Link to="/">← 回首頁</Link>
      </p>
      <h1>找興趣相同的人</h1>

      <form onSubmit={handleSearch}>
        <label>
          我的 username：
          <input
            value={username}
            maxLength={15}
            onChange={(e) => setUsername(e.target.value)}
            style={{ marginLeft: 8 }}
          />
        </label>
        <button type="submit" disabled={loading} style={{ marginLeft: 8 }}>
          {loading ? "搜尋中…" : "搜尋"}
        </button>
      </form>

      {errorMessage && <p style={{ color: "crimson" }}>錯誤：{errorMessage}</p>}

      {matches && matches.length === 0 && (
        <p>目前沒有和你興趣相同的使用者。</p>
      )}

      {matches && matches.length > 0 && (
        <table style={{ marginTop: 16, borderCollapse: "collapse", width: "100%" }}>
          <thead>
            <tr>
              <th style={{ textAlign: "left" }}>username</th>
              <th style={{ textAlign: "left" }}>shared_interests</th>
            </tr>
          </thead>
          <tbody>
            {matches.map((m) => (
              <tr key={m.username}>
                <td>{m.username}</td>
                <td>{m.shared_interests.join("、")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </main>
  );
}
