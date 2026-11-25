import { Outlet } from "react-router-dom";
import Sidebar from "@/components/Components/SideBar";
import { useEffect } from "react";
import { useAuthTokenStore } from "@/store/AuthStore";
import { useSocketStore } from "@/store/SocketStore";

export default function MainLayout() {
  const user = useAuthTokenStore(state => state.user);
  useEffect(() => {
    if (user) useSocketStore.getState().setSocket(user.role, user._id);
  }, [user]);
  return (
    <div className="min-h-screen bg-[#0A0A0F] lg:grid lg:grid-cols-[14rem_minmax(0,1fr)]">
      <Sidebar />
      <main className="min-w-0 pb-[calc(4.5rem+env(safe-area-inset-bottom))] lg:pb-0">
        <Outlet />
      </main>
    </div>
  );
}
