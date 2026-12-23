import { Link, useLocation } from "react-router-dom";

type SentState = {
  to?: string;
  country?: string;
} | null;

const localImg = (name: string) => `${import.meta.env.BASE_URL}images/${name}`;

export default function Sent() {
  const location = useLocation();
  const state = (location.state as SentState) ?? null;

  const subtitle = state?.to
    ? `Your pigeon is on its way to ${state.to}${state.country ? ` from the ${state.country}` : ""}.`
    : "Your pigeon is on its way.";

  return (
    <main className="sent">
      <div className="sent-inner">
        <h1 className="sent-title">Your postcard has been sent!</h1>
        <p className="sent-sub">{subtitle}</p>

        <div className="sent-scene" aria-hidden="true">
          <img
            className="sent-pigeon"
            src={localImg("sent-pigeon.png")}
            alt=""
          />
          <img
            className="sent-house"
            src={localImg("sent-house.png")}
            alt=""
          />
        </div>

        <nav className="sent-actions" aria-label="Next actions">
          <Link className="sent-btn primary" to="/history">
            View My History
          </Link>
          <Link className="sent-btn" to="/home">
            Back to Home
          </Link>
        </nav>
      </div>
    </main>
  );
}
