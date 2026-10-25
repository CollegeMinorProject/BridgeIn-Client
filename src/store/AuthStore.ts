import { create } from "zustand";
import { devtools } from "zustand/middleware";
interface AuthTokenState {
  accessToken: string;
  role: string;
  setAccessToken: (food: string) => void;
  setRole: (role: string) => void;
}
export const useAuthTokenStore = create<AuthTokenState>()(
  devtools((set) => ({
    accessToken: "",
    role: "",
    setAccessToken: (accessToken) => set(() => ({ accessToken })),
    setRole: (role: string) => set(() => ({ role })),
  })),
);
