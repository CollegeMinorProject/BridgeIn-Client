import { useState } from "react";
import axios from "axios";
import axiosCall from "../lib/axiosCall";
import {
  useAuthTokenStore,
  type SafeUser,
  type UserRole,
} from "@/store/AuthStore";
import { useGoogleLogin } from "@react-oauth/google";
import { useNavigate } from "react-router-dom";
import { useSocketStore } from "@/store/SocketStore";
export interface LoginCredentials {
  email: string;
  password: string;
}

export interface LoginResponse {
  data: {
    accessToken: string;
    role: string;
  };
}
export interface getMeResponse {
  data: SafeUser;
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

export interface VerifyRegisterResponse {
  accessToken: string;
  role: string;
}

export interface UseAuthReturn {
  login: (email: string, password: string) => Promise<LoginResponse | null>;
  logout: () => Promise<void>;
  handleGoogleSignIn: () => void;
  registerRequest: (
    name: string,
    email: string,
    password: string,
  ) => Promise<RegisterResponse | null>;
  verifyRegister: (email: string, otp: string) => Promise<boolean>;
  loading: boolean;
  error: string | null;
}

export function useAuth(): UseAuthReturn {
  const navigate = useNavigate();
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const logIn = useAuthTokenStore((s) => s.logIn);
  const clearAuth = useAuthTokenStore((s) => s.logout);
  const connectSocket = useSocketStore((s) => s.setSocket);
  const disconnectSocket = useSocketStore((s) => s.disconnectSocket);
  const run = async <T>(action: () => Promise<T>): Promise<T | null> => {
    setLoading(true);
    setError(null);
    try {
      return await action();
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message ?? err.message);
        console.log(err);
      } else {
        setError("An unexpected error occurred");
      }
      return null;
    } finally {
      setLoading(false);
    }
  };
  async function LogInFunction(
    accessToken: string,
    role: UserRole,
  ): Promise<void> {
    await run(async () => {
      logIn({ accessToken, role, user: null });
      const res = await axiosCall.get<getMeResponse>("/auth/me");
      logIn({ accessToken, role, user: res.data.data });
      console.log(res);
      console.log("Response ", res.data.data._id);
      connectSocket(role, res.data.data._id);
      navigate("/home");
    });
  }

  const login = (
    email: string,
    password: string,
  ): Promise<LoginResponse | null> =>
    run(async () => {
      const credentials: LoginCredentials = { email, password };
      const { data } = await axiosCall.post<LoginResponse>(
        "/auth/login",
        credentials,
      );
      await LogInFunction(data.data.accessToken, data.data.role as UserRole);
      return data;
    });

  const handleGoogleSignIn = useGoogleLogin({
    flow: "auth-code",
    onSuccess: (codeResponse) => {
      run(async () => {
        const { data } = await axiosCall.post<LoginResponse>(
          "/auth/google/callback",
          {
            code: codeResponse.code,
          },
        );
        await LogInFunction(data.data.accessToken, data.data.role as UserRole);
      });
    },
    onError: () => setError("Google login failed"),
  });

  const logout = async (): Promise<void> => {
    try {
      await axiosCall.post("auth/logout");
    } catch {
    } finally {
      clearAuth();
      navigate("/login");
      disconnectSocket();
    }
  };

  const registerRequest = (
    name: string,
    email: string,
    password: string,
  ): Promise<RegisterResponse | null> =>
    run(async () => {
      const credentials: RegisterCredentials = { name, email, password };
      const { data } = await axiosCall.post<RegisterResponse>(
        "/auth/register",
        credentials,
      );
      alert("OTP Sent for verification");
      return data;
    });

  const verifyRegister = async (
    email: string,
    otp: string,
  ): Promise<boolean> => {
    const credentials: RegisterOTPCredentials = { email, otp };
    const result = await run(async () => {
      const { data } = await axiosCall.post<VerifyRegisterResponse>(
        "/auth/verifyEmail",
        credentials,
      );
      LogInFunction(data.accessToken, data.role as UserRole);
      return true;
    });
    if (result) alert("Registration successful!");
    return result ?? false;
  };

  return {
    login,
    logout,
    registerRequest,
    verifyRegister,
    handleGoogleSignIn,
    loading,
    error,
  };
}
