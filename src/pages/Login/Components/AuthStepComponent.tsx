import { ArrowLeft, Loader2 } from "lucide-react";
import {
  PasswordField,
  EmailField,
  GoogleSignInButton,
  OtpField,
  Register,
  LogIn,
} from "./AuthComponets";
import type { AuthStep } from "../LogInConsts";

export function ErrorText({ message }: { message: string | null }) {
  if (!message) return null;
  return <p className="-mt-1 text-center text-sm text-red-400">{message}</p>;
}

export function SubmitButton({
  label,
  busy,
}: {
  label: string;
  busy: boolean;
}) {
  return (
    <button
      type="submit"
      disabled={busy}
      className="mt-2 flex h-10 items-center justify-center gap-2 rounded-lg bg-violet-600 font-medium text-zinc-100 shadow-lg shadow-violet-500/20 transition-all duration-300 hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-60"
    >
      {busy && <Loader2 size={16} className="animate-spin" />}
      {`${label}`}
    </button>
  );
}

export function ResendLink({
  onClick,
  disabled,
}: {
  onClick: () => void;
  disabled: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="self-start text-xs font-medium text-cyan-400 transition-colors duration-300 hover:text-cyan-300 disabled:opacity-60"
    >
      Resend code
    </button>
  );
}

export function BackToLogin({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="-ml-1 mb-4 flex items-center gap-1 text-sm text-zinc-400 transition-colors duration-300 hover:text-zinc-100"
    >
      <ArrowLeft size={16} />
      Back to login
    </button>
  );
}

export function AuthFooter({
  mode,
  onSwitch,
  onGoogleClick,
}: {
  mode: "login" | "register";
  onSwitch: () => void;
  onGoogleClick: () => void;
}) {
  const isLogin = mode === "login";
  return (
    <>
      <p className="mt-6 text-center text-sm text-zinc-400">
        {isLogin ? "Don't have an account? " : "Already have an account? "}
        <button
          className="font-medium text-violet-400 transition-colors duration-300 hover:text-violet-300"
          onClick={onSwitch}
        >
          {isLogin ? "Sign up" : "Log in"}
        </button>
      </p>
      <div className="mt-6 flex items-center gap-3">
        <div className="h-px flex-1 bg-white/10" />
        <span className="text-xs text-zinc-500">OR</span>
        <div className="h-px flex-1 bg-white/10" />
      </div>
      <div className="mt-4">
        <GoogleSignInButton onClick={onGoogleClick} />
      </div>
    </>
  );
}

type LoginStepProps = {
  email: string;
  setEmail: (v: string) => void;
  password: string;
  setPassword: (v: string) => void;
  goTo: (step: AuthStep) => void;
};

export function LoginStep({
  email,
  setEmail,
  password,
  setPassword,
  goTo,
}: LoginStepProps) {
  return (
    <>
      <LogIn
        email={email}
        setEmail={setEmail}
        password={password}
        setPassword={setPassword}
        goTo={goTo}
      />
      <button
        type="button"
        onClick={() => goTo("getLogInOTP")}
        className="self-start text-xs font-medium text-cyan-400 transition-colors duration-300 hover:text-cyan-300"
      >
        Log in with OTP instead
      </button>
    </>
  );
}

type RegisterStepProps = {
  userName: string;
  setUserName: (v: string) => void;
  email: string;
  setEmail: (v: string) => void;
  password: string;
  setPassword: (v: string) => void;
  confirmPassword: string;
  setConfirmPassword: (v: string) => void;
};

export function RegisterStep(props: RegisterStepProps) {
  return <Register {...props} />;
}

export function VerifyRegisterOtpStep({
  otp,
  setOtp,
  onResend,
  submitting,
}: {
  otp: string;
  setOtp: (v: string) => void;
  onResend: () => void;
  submitting: boolean;
}) {
  return (
    <>
      <OtpField value={otp} onChange={setOtp} />
      <ResendLink onClick={onResend} disabled={submitting} />
    </>
  );
}

export function RequestLogInOtpStep({
  email,
  setEmail,
}: {
  email: string;
  setEmail: (v: string) => void;
}) {
  return <EmailField value={email} onChange={setEmail} autoFocus />;
}

export function EnterLogInOtpStep({
  otp,
  setOtp,
  onResend,
  submitting,
}: {
  otp: string;
  setOtp: (v: string) => void;
  onResend: () => void;
  submitting: boolean;
}) {
  return (
    <>
      <OtpField value={otp} onChange={setOtp} />
      <ResendLink onClick={onResend} disabled={submitting} />
    </>
  );
}

export function RequestPasswordResetStep({
  email,
  setEmail,
}: {
  email: string;
  setEmail: (v: string) => void;
}) {
  return <EmailField value={email} onChange={setEmail} autoFocus />;
}

export function ResetPasswordStep({
  otp,
  setOtp,
  newPassword,
  setNewPassword,
  confirmNewPassword,
  setConfirmNewPassword,
  onResend,
  submitting,
}: {
  otp: string;
  setOtp: (v: string) => void;
  newPassword: string;
  setNewPassword: (v: string) => void;
  confirmNewPassword: string;
  setConfirmNewPassword: (v: string) => void;
  onResend: () => void;
  submitting: boolean;
}) {
  return (
    <>
      <OtpField value={otp} onChange={setOtp} />
      <PasswordField
        id="newPassword"
        label="New password"
        value={newPassword}
        onChange={setNewPassword}
        autoComplete="new-password"
      />
      <PasswordField
        id="confirmNewPassword"
        label="Confirm new password"
        value={confirmNewPassword}
        onChange={setConfirmNewPassword}
        autoComplete="new-password"
      />
      <ResendLink onClick={onResend} disabled={submitting} />
    </>
  );
}
export function sendLogInOTPStep({
  otp,
  setOtp,
  onResend,
  submitting,
}: {
  otp: string;
  setOtp: (v: string) => void;
  newPassword: string;
  setNewPassword: (v: string) => void;
  confirmNewPassword: string;
  setConfirmNewPassword: (v: string) => void;
  onResend: () => void;
  submitting: boolean;
}) {
  return (
    <>
      <OtpField value={otp} onChange={setOtp} />
      <ResendLink onClick={onResend} disabled={submitting} />
    </>
  );
}
