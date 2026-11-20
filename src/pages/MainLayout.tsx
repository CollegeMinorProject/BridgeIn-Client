import { Outlet } from "react-router-dom";
import Sidebar from "@/components/Components/SideBar";
import { useEffect } from "react";
import { useAuth } from "@/hooks/useAuthhook";

export default function MainLayout() {
  const { StartFunction } = useAuth();
  useEffect(() => {
    StartFunction();
  }, []);
  return (
    <div className="lg:pl-61 bg-[#0A0A0F] min-h-screen relative">
      <Sidebar />
      <main className="min-h-screen pb-14 lg:pb-0">
        <Outlet />
      </main>
    </div>
  );
}
