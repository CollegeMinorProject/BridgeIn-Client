import { useCallback, useState } from "react";
import { toast } from "sonner";
import axios from "axios";
import axiosCall from "../lib/axiosCall";
import { authRoutes } from "@/lib/apiConfig";
import {
  useAuthTokenStore,
  type SafeUser,
} from "@/store/AuthStore";
import { useGoogleLogin } from "@react-oauth/google";
import { useSocketStore } from "@/store/SocketStore";
import { useNotificationStore } from "@/store/NotificationStore";
import { navigateTo } from "@/lib/Navigation";

export function useAuth(): UseAuthReturn {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const logIn = useAuthTokenStore((s) => s.logIn);
  const clearAuth = useAuthTokenStore((s) => s.logout);
  const connectSocket = useSocketStore((s) => s.setSocket);
  const disconnectSocket = useSocketStore((s) => s.disconnectSocket);
  const setNotification = useNotificationStore((s) => s.SetAll);

  // NOTE: if this file is ever renamed to .tsx, write the generic as <T,>
  const run = useCallback(
    async <T>(action: () => Promise<T>): Promise<T | null> => {
      setLoading(true);
      setError(null);
      try {
        return await action();
      } catch (err) {
        if (axios.isAxiosError(err)) {
          setError(err.response?.data?.message ?? err.message);
        } else {
          setError("An unexpected error occurred");
        }
        console.error(err);
        return null;
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  // Fetches the current user and fills every store. Throws on failure,
  // so the surrounding run() can catch it.
  const loadSession = useCallback(async (): Promise<void> => {
    const res = await axiosCall.get<getMeResponse>(authRoutes.me);
    const {
      unreadNotificationsCount,
      unreadJobNotificationsCount,
      unreadMessagesCount,
      ...user
    } = res.data.data;

    // Read AFTER the request: the refresh interceptor may have
    // replaced the token while /auth/me was in flight.
    const { accessToken } = useAuthTokenStore.getState();
    if (!accessToken) return;
    const { role } = user;

    logIn({ accessToken, role, user });

    connectSocket(role, user._id);
    setNotification(
      unreadNotificationsCount,
      unreadJobNotificationsCount,
      unreadMessagesCount,
    );
  }, [logIn, connectSocket, setNotification]);

  // Plain function (no run): callers wrap it, so errors propagate.
  const signInWithToken = useCallback(
    async (accessToken: string): Promise<void> => {
      // Token goes into the store first so axiosCall can attach it to /auth/me.
      useAuthTokenStore.getState().setAccessToken(accessToken);
      try {
        await loadSession();
      } catch (err) {
        clearAuth();
        throw err;
      }
      navigateTo("/");
    },
    [loadSession, clearAuth],
  );

  const StartFunction = useCallback(async (): Promise<void> => {
    await run(loadSession);
  }, [run, loadSession]);

  const login = useCallback(
    (email: string, password: string): Promise<LoginResponse | null> =>
      run(async () => {
        const credentials: LoginCredentials = { email, password };
        const { data } = await axiosCall.post<LoginResponse>(
          authRoutes.login,
          credentials,
        );
        await signInWithToken(data.data.accessToken);
        return data;
      }),
    [run, signInWithToken],
  );

  const handleGoogleSignIn = useGoogleLogin({
    flow: "auth-code",
    onSuccess: (codeResponse) => {
      void run(async () => {
        const { data } = await axiosCall.post<LoginResponse>(
          authRoutes.googleCallback,
          { code: codeResponse.code },
        );
        await signInWithToken(data.data.accessToken);
      });
    },
    onError: () => setError("Google login failed"),
  });

  const logout = useCallback(async (): Promise<void> => {
    try {
      await axiosCall.get(authRoutes.logout);
    } catch (err) {
      console.error("Logout request failed:", err);
    } finally {
      disconnectSocket();
      clearAuth();
      setNotification(0, 0, 0);
      navigateTo("/login");
    }
  }, [disconnectSocket, clearAuth, setNotification]);

  const registerRequest = useCallback(
    (
      name: string,
      email: string,
      password: string,
    ): Promise<RegisterResponse | null> =>
      run(async () => {
        const credentials: RegisterCredentials = { name, email, password };
        const { data } = await axiosCall.post<RegisterResponse>(
          authRoutes.register,
          credentials,
        );
        toast.success("Verification code sent");
        return data;
      }),
    [run],
  );

  const verifyRegister = useCallback(
    async (email: string, otp: string): Promise<boolean> => {
      const credentials: RegisterOTPCredentials = { email, otp };
      const result = await run(async () => {
        const { data } = await axiosCall.post<LoginResponse>(
          authRoutes.verifyEmail,
          credentials,
        );
        await signInWithToken(data.data.accessToken);
        return true;
      });
      if (result) toast.success("Registration successful");
      return result ?? false;
    },
    [run, signInWithToken],
  );

  const generateResetPasswordOTP = useCallback(
    async (email: string): Promise<boolean> => {
      const result = await run(async () => {
        await axiosCall.post(authRoutes.requestPasswordReset, { email });
        return true;
      });
      return result ?? false;
    },
    [run],
  );

  const resetPasswordwithOTP = useCallback(
    async (
      email: string,
      otp: string,
      newPassword: string,
    ): Promise<boolean> => {
      const result = await run(async () => {
        await axiosCall.post(authRoutes.resetPassword, {
          email,
          otp,
          password: newPassword,
        });
        return true;
      });
      return result ?? false;
    },
    [run],
  );

  const generateLoginOTP = useCallback(
    async (email: string): Promise<boolean> => {
      const result = await run(async () => {
        await axiosCall.post(authRoutes.requestLoginOtp, { email });
        return true;
      });
      return result ?? false;
    },
    [run],
  );

  const logInWithOTP = useCallback(
    async (email: string, otp: string): Promise<boolean> => {
      const result = await run(async () => {
        const { data } = await axiosCall.post<LoginResponse>(
          authRoutes.loginWithOtp,
          { email, otp },
        );
        await signInWithToken(data.data.accessToken);
        return true;
      });
      return result ?? false;
    },
    [run, signInWithToken],
  );

  return {
    login,
    logout,
    registerRequest,
    StartFunction,
    verifyRegister,
    generateResetPasswordOTP,
    resetPasswordwithOTP,
    generateLoginOTP,
    logInWithOTP,
    handleGoogleSignIn,
    loading,
    error,
  };
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface LoginResponse {
  data: {
    accessToken: string;
  };
}

export interface getMeResponse {
  data: SafeUser & {
    unreadNotificationsCount: number;
    unreadJobNotificationsCount: number;
    unreadMessagesCount: number;
  };
}

export interface RegisterCredentials {
  name: string;
  email: string;
  password: string;
}

export interface RegisterResponse {
  message: string;
}

export interface RegisterOTPCredentials {
  email: string;
  otp: string;
}

export interface UseAuthReturn {
  login: (email: string, password: string) => Promise<LoginResponse | null>;
  logout: () => Promise<void>;
  StartFunction: () => Promise<void>;
  handleGoogleSignIn: () => void;
  registerRequest: (
    name: string,
    email: string,
    password: string,
  ) => Promise<RegisterResponse | null>;
  verifyRegister: (email: string, otp: string) => Promise<boolean>;
  generateResetPasswordOTP: (email: string) => Promise<boolean>;
  resetPasswordwithOTP: (
    email: string,
    otp: string,
    newPassword: string,
  ) => Promise<boolean>;
  generateLoginOTP: (email: string) => Promise<boolean>;
  logInWithOTP: (email: string, otp: string) => Promise<boolean>;
  loading: boolean;
  error: string | null;
}
