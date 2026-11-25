import { create } from "zustand";
import { devtools } from "zustand/middleware";
import { io, Socket } from "socket.io-client";
import type { UserRole } from "./AuthStore";
import { authRoutes, backendUrl } from "@/lib/apiConfig";
import axiosCall from "@/lib/axiosCall";
import { useAuthTokenStore } from "./AuthStore";

interface SocketState {
  socket: Socket | null; // reactive — select this in components
  connected: boolean;
  socketId: string | null;
  setSocket: (role: UserRole, userId: string) => void;
  disconnectSocket: () => void;
  getSocket: () => Socket | null; // imperative access, for non-component code
}

export const useSocketStore = create<SocketState>()(
  devtools(
    (set, get) => ({
      socket: null,
      connected: false,
      socketId: null,
      setSocket: () => {
        if (get().socket?.active) return;

        const socket = io(backendUrl, {
          auth: (callback) => callback({ token: useAuthTokenStore.getState().accessToken }),
          autoConnect: true,
        });

        socket.on("connect", () =>
          set(
            { connected: true, socketId: socket.id ?? null },
            false,
            "socket/connect",
          ),
        );
        socket.on("disconnect", () =>
          set({ connected: false, socketId: null }, false, "socket/disconnect"),
        );
        socket.on("connect_error", async (error) => {
          if (error.message !== "Unauthorized") return;
          const previousToken = useAuthTokenStore.getState().accessToken;
          try {
            await axiosCall.get(authRoutes.me);
            const token = useAuthTokenStore.getState().accessToken;
            if (get().socket === socket && token && token !== previousToken) socket.connect();
          } catch {
            // The session interceptor handles an expired sign-in.
          }
        });

        set({ socket }, false, "socket/setSocket");
      },
      disconnectSocket: () => {
        get().socket?.removeAllListeners();
        get().socket?.disconnect();
        set(
          { socket: null, connected: false, socketId: null },
          false,
          "socket/manualDisconnect",
        );
      },
      getSocket: () => get().socket,
    }),
    { name: "SocketStore", store: "AppStore" },
  ),
);
