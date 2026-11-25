import { create } from "zustand";
import { devtools, persist } from "zustand/middleware";
// types/user.ts — safe to use on both frontend and backend, no mongoose import
export const USER_ROLES = ["candidate", "recruiter", "employer", "admin"] as const;
export type UserRole = (typeof USER_ROLES)[number];

export interface SafeUser {
  _id: string;
  name: string;
  email: string;
  avatar: string;
  role: UserRole;
  headline?: string;
  description?: string;
  skills?: string[];
  createdAt: string;
  updatedAt: string;
}
interface AuthState {
  accessToken: string;
  role: string;
  isLogIn: boolean;
  user: SafeUser | null;
  setAccessToken: (accessToken: string) => void;
  setRole: (role: string) => void;
  setLogIn: (isLogIn: boolean) => void;
  logIn: (data: {
    accessToken: string;
    role: string;
    user: SafeUser | null;
  }) => void;
  logout: () => void;
  setUser: (user: SafeUser) => void;
}

export const useAuthTokenStore = create<AuthState>()(
  devtools(
    persist(
      (set) => ({
        accessToken: "",
        role: "",
        isLogIn: false,
        user: null,
        setAccessToken: (accessToken) =>
          set({ accessToken }, false, "setAccessToken"),
        setRole: (role) => set({ role }, false, "setRole"),
        setLogIn: (isLogIn) => set({ isLogIn }, false, "setLogIn"),
        logIn: ({ accessToken, role, user }) =>
          set({ accessToken, role, isLogIn: true, user }, false, "logIn"),
        logout: () =>
          set(
            { accessToken: "", role: "", isLogIn: false, user: null },
            false,
            "logout",
          ),
        setUser: (user) => set({ user }, false, "setUser"),
      }),
      {
        name: "auth-store",
        partialize: () => ({}),
      },
    ),
    { name: "AuthStore", store: "AppStore" },
  ),
);
