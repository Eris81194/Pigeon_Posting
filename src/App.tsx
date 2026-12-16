import { Route, Routes } from "react-router-dom";
import Auth from "./components/Auth";
import Home from "./components/Home";
import Interests from "./components/Interests";
import Match from "./components/Match";
import Profile from "./components/Profile";
import AdminPage from "./components/AdminPage";
import PostcardEditor from "./components/PostcardEditor";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/auth" element={<Auth />} />
      <Route path="/profile" element={<Profile />} />
      <Route path="/interests" element={<Interests />} />
      <Route path="/match" element={<Match />} />
      <Route path="/postcard/edit" element={<PostcardEditor />} />
      <Route path="/admin" element={<AdminPage />} />
    </Routes>
  );
}
