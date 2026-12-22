import { Route, Routes } from "react-router-dom";
import Auth from "./components/Auth";
import History from "./components/History";
import Interests from "./components/Interests";
import Landing from "./components/Landing";   // 新增（取代 Home）
import MyProfile from "./components/MyProfile";
import Profile from "./components/Profile";
import Sent from "./components/Sent";
import AdminPage from "./components/AdminPage";
import MainPage from "./components/MainPage";
import PostcardEditor from "./components/PostcardEditor";
import Drafts from "./components/Drafts";
import PostcardReview from "./components/PostcardReview";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />   {/* 原本是 <Home /> */}
      <Route path="/home" element={<MainPage />} />
      <Route path="/auth" element={<Auth />} />
      <Route path="/profile" element={<Profile />} />
      <Route path="/my-profile" element={<MyProfile />} />
      <Route path="/interests" element={<Interests />} />
      <Route path="/history" element={<History />} />
      <Route path="/sent" element={<Sent />} />
      <Route path="/postcard/edit" element={<PostcardEditor />} />
      <Route path="/postcard/review" element={<PostcardReview />} />
      <Route path="/drafts" element={<Drafts />} />
      <Route path="/admin" element={<AdminPage />} />
    </Routes>
  );
}