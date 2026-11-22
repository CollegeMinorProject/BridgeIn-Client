import { create } from "zustand";
import { devtools } from "zustand/middleware";
import { io, Socket } from "socket.io-client";
import type { UserRole } from "./AuthStore";
import { backendUrl } from "@/lib/apiConfig";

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
      setSocket: (role, userId) => {
        if (get().socket?.connected) return;

        const socket = io(backendUrl, {
          query: { role, userId },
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
