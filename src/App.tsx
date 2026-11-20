import "./App.css";
import LoginForm from "./pages/Login/LoginPages";
import HomePage from "./pages/Home/HomePage";
import Notification from "./pages/Notification/Notification";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Comments from "./pages/Comments/Comments";
import MainLayout from "./pages/MainLayout";
import { Navigate } from "react-router-dom";
import { Toaster } from "@/components/ui/sonner";
import ProfilePage from "./pages/Home/HomePage";
import Chat from "./pages/Chat/Chat";
import Conversation from "./pages/Conversation/Conversation";
import Post from "./pages/Post/Post";
import Like from "./pages/Like/Like";
import JobPost from "./pages/JobPost/JobPost";
import InterviewPage from "./pages/InterviewPage/InterviewPage";
import NavigationSetter from "./lib/NavigatorSetter";
function App() {
  return (
    <BrowserRouter>
      <NavigationSetter />
      <Routes>
        <Route path="/login" element={<LoginForm />} />
        <Route path="/Interview/:roomId" element={<InterviewPage />} />
        <Route element={<MainLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/comments/:id" element={<Comments />} />
          <Route path="/notification" element={<Notification />} />
          <Route path="/profile/:id" element={<ProfilePage />} />
          <Route path="/Chats" element={<Chat />} />
          <Route path="/Conversation/:id" element={<Conversation />} />
          <Route path="/Post/:id" element={<Post />} />
          <Route path="/JobPost/:id" element={<JobPost />} />
          <Route path="/Likes/:id" element={<Like />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <Toaster position="top-right" />
    </BrowserRouter>
  );
}
export default App;
