import axios from "axios";
import type { AxiosError, InternalAxiosRequestConfig } from "axios";
import { useAuthTokenStore } from "@/store/AuthStore";
import { navigateTo } from "./Navigation";
import { authRoutes, backendUrl } from "./apiConfig";

interface RetryableRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

interface QueueItem {
  resolve: (token: string) => void;
  reject: (error: unknown) => void;
}

interface RefreshResponse {
  data: { accessToken: string };
}

const publicAuthRoutes = new Set<string>([
  authRoutes.login,
  authRoutes.register,
  authRoutes.verifyEmail,
  authRoutes.refresh,
  authRoutes.requestPasswordReset,
  authRoutes.resetPassword,
  authRoutes.requestLoginOtp,
  authRoutes.loginWithOtp,
  authRoutes.googleCallback,
]);

const axiosCall = axios.create({
  baseURL: backendUrl,
  withCredentials: true, // sends the refreshToken cookie
  headers: { "Content-Type": "application/json" },
});

// Attach the access token from zustand to every request
axiosCall.interceptors.request.use((config) => {
  const { accessToken } = useAuthTokenStore.getState();
  if (accessToken) config.headers.Authorization = `Bearer ${accessToken}`;
  return config;
});

let isRefreshing = false;
let waitingQueue: QueueItem[] = [];

const processQueue = (error: unknown | null, token = ""): void => {
  waitingQueue.forEach((p) => (error ? p.reject(error) : p.resolve(token)));
  waitingQueue = [];
};

axiosCall.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as RetryableRequestConfig | undefined;

    // No config means it's not a normal request error, just pass it on
    if (!originalRequest) return Promise.reject(error);

    if (error.response?.status === 401 && !originalRequest._retry) {
      if (publicAuthRoutes.has(originalRequest.url ?? "")) {
        return Promise.reject(error);
      }

      originalRequest._retry = true;

      // A refresh is already running: wait for it, then retry with the new token
      if (isRefreshing) {
        return new Promise<string>((resolve, reject) => {
          waitingQueue.push({ resolve, reject });
        }).then((token) => {
          originalRequest.headers.Authorization = `Bearer ${token}`;
          return axiosCall(originalRequest);
        });
      }

      isRefreshing = true;

      try {
        // Refresh token goes as a cookie; new access token comes back in the JSON
        const response = await axiosCall.post<RefreshResponse>(authRoutes.refresh);
        const { accessToken } = response.data.data;
        useAuthTokenStore.getState().setAccessToken(accessToken);

        processQueue(null, accessToken);
        originalRequest.headers.Authorization = `Bearer ${accessToken}`;
        return axiosCall(originalRequest);
      } catch (refreshError) {
        processQueue(refreshError);
        useAuthTokenStore.getState().logout(); // clears token, role and isLogIn
        navigateTo("/login");
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  },
);

export default axiosCall;
