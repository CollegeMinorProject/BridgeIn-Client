export const backendUrl = import.meta.env.VITE_API_URL ||
  (import.meta.env.PROD ? window.location.origin : "http://localhost:3000");

export const authRoutes = {
  login: "/auth/login",
  register: "/auth/register",
  verifyEmail: "/auth/verifyEmail",
  refresh: "/auth/getNewAccessToken",
  logout: "/auth/logout",
  requestPasswordReset: "/auth/generateResetPasswordOTP",
  resetPassword: "/auth/resetPassword",
  requestLoginOtp: "/auth/generateLogInOTP",
  loginWithOtp: "/auth/LogInWithOTP",
  googleCallback: "/auth/google/callback",
  me: "/auth/me",
} as const;
