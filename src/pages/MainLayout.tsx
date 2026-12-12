import { Outlet, useMatch } from "react-router-dom";
import Sidebar from "@/components/Components/SideBar";
import { useEffect } from "react";
import { useAuthTokenStore } from "@/store/AuthStore";
import { useSocketStore } from "@/store/SocketStore";
import { useNotificationStore } from "@/store/NotificationStore";
import axiosCall from "@/lib/axiosCall";

export default function MainLayout() {
  const user = useAuthTokenStore(state => state.user);
  const socket = useSocketStore(state => state.socket);
  const onNotificationsPage = Boolean(useMatch("/notification"));
  useEffect(() => {
    if (user) useSocketStore.getState().setSocket(user.role, user._id);
  }, [user]);
  useEffect(() => {
    if (!user || !socket || onNotificationsPage) return;
    let request: AbortController | undefined;
    function refreshUnread() {
      request?.abort();
      const controller = new AbortController();
      request = controller;
      void axiosCall.get<{ data: { total: number; jobs: number } }>("/notifications/unread", {
        signal: controller.signal,
      }).then(({ data }) => {
        if (controller.signal.aborted) return;
        const store = useNotificationStore.getState();
        store.changeNotification(data.data.total);
        store.changeJobNotification(data.data.jobs);
      }).catch(() => {
        // Keep the last known counts until the next refresh.
      });
    }
    socket.on("notification:created", refreshUnread);
    socket.on("connect", refreshUnread);
    window.addEventListener("focus", refreshUnread);
    refreshUnread();
    return () => {
      request?.abort();
      socket.off("notification:created", refreshUnread);
      socket.off("connect", refreshUnread);
      window.removeEventListener("focus", refreshUnread);
    };
  }, [user, socket, onNotificationsPage]);
  return (
    <div className="min-h-screen bg-background lg:grid lg:grid-cols-[14rem_minmax(0,1fr)]">
      <Sidebar />
      <main className="min-w-0 pb-[calc(4.5rem+env(safe-area-inset-bottom))] lg:pb-0">
        <Outlet />
      </main>
    </div>
  );
}
