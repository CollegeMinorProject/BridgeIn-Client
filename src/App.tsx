import "./App.css";
import LoginForm from "./pages/Login/LoginPages";
import HomePage from "./pages/Home/HomePage";
import SearchPage from "./pages/Search/SearchPage";
import Notification from "./pages/Notification/Notification";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Comments from "./pages/Comments/Comments";
import MainLayout from "./pages/MainLayout";
import ProtectedRoutes from "./pages/ProtectedRoutes";
import { Navigate } from "react-router-dom";
import { Toaster } from "@/components/ui/sonner";
import ProfilePage from "./pages/Profile/Profile";
import EditProfile from "./pages/Profile/EditProfile";
import Chat from "./pages/Chat/Chat";
import Post from "./pages/Post/Post";
import Like from "./pages/Like/Like";
import Applications from "./pages/Applications/Applications";
import RecruiterRequests from "./pages/Applications/RecruiterRequests";
import SubmittedResume from "./pages/Applications/SubmittedResume";
import JobPost from "./pages/JobPost/JobPost";
import InterviewPage from "./pages/InterviewPage/InterviewPage";
import MockInterviewInstructionsPage from "./pages/MockInterview/MockInterviewInstructionsPage";
import MockInterviewResultPage from "./pages/MockInterview/MockInterviewResultPage";
import MockInterviewHistoryPage from "./pages/MockInterview/MockInterviewHistoryPage";
import NavigationSetter from "./lib/NavigatorSetter";
function App() {
  return (
    <BrowserRouter>
      <NavigationSetter />
      <Routes>
        <Route path="/login" element={<LoginForm />} />
        <Route element={<ProtectedRoutes />}>
          <Route path="/job-applications/:id/resume" element={<SubmittedResume />} />
          <Route path="/profile/resumes/:id" element={<SubmittedResume ownResume />} />
          <Route path="/Interview/:roomId" element={<InterviewPage />} />
          <Route element={<MainLayout />}>
            <Route path="/ai-demo-interview/:interviewId/result" element={<MockInterviewResultPage />} />
            <Route path="/ai-demo-interview" element={<MockInterviewInstructionsPage />} />
            <Route path="/interview-history" element={<MockInterviewHistoryPage />} />
            <Route path="/" element={<HomePage />} />
            <Route path="/search" element={<SearchPage />} />
            <Route path="/comments/:id" element={<Comments />} />
            <Route path="/notification" element={<Notification />} />
            <Route path="/profile/:id?" element={<ProfilePage />} />
            <Route path="/edit-profile" element={<EditProfile />} />
            <Route path="/Chats/:id?" element={<Chat />} />
            <Route path="/Conversation/:id" element={<Chat />} />
            <Route path="/Post/:id" element={<Post />} />
            <Route path="/recruiter-requests" element={<RecruiterRequests />} />
            <Route path="/job-applications" element={<Applications key="recruiter" recruiter />} />
            <Route path="/my-applications" element={<Applications key="candidate" />} />
            <Route path="/JobPost/:id" element={<JobPost />} />
            <Route path="/Likes/:id" element={<Like />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
      <Toaster position="top-right" />
    </BrowserRouter>
  );
}
export default App;
