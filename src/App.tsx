import "./App.css";
import LoginForm from "./pages/Login/LoginPages";
import Home from "./pages/Home/Home";
import Notification from "./pages/Notification/Notification";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import MainLayout from "./pages/MainLayout";
import { Navigate } from "react-router-dom";
import { Toaster } from "@/components/ui/sonner";
function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginForm />} />

        {/* Sidebar on every page inside this group */}
        <Route element={<MainLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/notification" element={<Notification />} />
        </Route>

        {/* Unknown URLs go to home */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <Toaster position="top-right" />
    </BrowserRouter>
  );
}
export default App;
