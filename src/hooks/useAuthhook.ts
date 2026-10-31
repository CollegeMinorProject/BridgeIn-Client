import { useState } from "react";
import axios from "axios";
import axiosCall from "../lib/axiosCall";
import { useAuthTokenStore } from "@/store/AuthStore";
import { useGoogleLogin } from "@react-oauth/google";

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface LoginResponse {
  data: {
    accessToken: string;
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

export interface VerifyRegisterResponse {
  accessToken: string;
}

export interface UseAuthReturn {
  login: (email: string, password: string) => Promise<LoginResponse | null>;
  logout: () => void;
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
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const setAccessToken = useAuthTokenStore((s) => s.setAccessToken);
  const run = async <T>(action: () => Promise<T>): Promise<T | null> => {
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
      return null;
    } finally {
      setLoading(false);
    }
  };

  const login = (
    email: string,
    password: string,
  ): Promise<LoginResponse | null> =>
    run(async () => {
      const credentials: LoginCredentials = { email, password };
      const { data } = await axiosCall.post<LoginResponse>(
        "/login",
        credentials,
      );
      setAccessToken(data?.data?.accessToken);
      alert("LogIn SuccessFull");
      return data;
    });
  const handleGoogleSignIn = useGoogleLogin({
    flow: "auth-code",
    onSuccess: async (codeResponse) => {
      try {
        const response = await axios.post(
          "http://localhost:3000/google/callback",
          { code: codeResponse.code },
          { withCredentials: true },
        );
        console.log("Login successful:", response.data);
      } catch (error) {
        console.error("Authentication failed:", error);
      }
    },
    onError: (error) => console.log("Google Login Failed:", error),
  });
  const logout = (): void => {
    localStorage.removeItem("token");
    window.location.href = "/login";
  };

  const registerRequest = (
    name: string,
    email: string,
    password: string,
  ): Promise<RegisterResponse | null> =>
    run(async () => {
      const credentials: RegisterCredentials = { name, email, password };
      const { data } = await axiosCall.post<RegisterResponse>(
        "/register",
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
    try {
      const { data } = await axiosCall.post<VerifyRegisterResponse>(
        "/verifyEmail",
        credentials,
      );
      setAccessToken(data.accessToken);
      console.log("hitting verification section");
      console.log(data);
      alert("Registration successful!");
      return true;
    } catch (error) {
      console.log(error);
    }
    return false;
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
