import { Route, Routes } from "react-router-dom";
import Auth from "./pages/Auth";
import Home from "./pages/Home";
import Interests from "./pages/Interests";
import Match from "./pages/Match";
import Profile from "./pages/Profile";
import AdminPage from "./admin/AdminPage";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/auth" element={<Auth />} />
      <Route path="/profile" element={<Profile />} />
      <Route path="/interests" element={<Interests />} />
      <Route path="/match" element={<Match />} />
      <Route path="/admin" element={<AdminPage />} />
    </Routes>
  );
}
