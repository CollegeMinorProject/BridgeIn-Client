import { useState } from "react";
import type { AuthStep } from "./LogInConsts";
import { STEP_COPY, AUTH_STEPS, SUBMIT_LABEL } from "./LogInConsts";
import { useAuth } from "../../hooks/useAuthhook";

import {
  ErrorText,
  SubmitButton,
  BackToLogin,
  AuthFooter,
  LoginStep,
  RegisterStep,
  VerifyRegisterOtpStep,
  EnterLogInOtpStep,
  RequestPasswordResetStep,
  ResetPasswordStep,
  RequestLogInOtpStep,
} from "./Components/AuthStepComponent";

export default function LoginForm() {
  const {
    login,
    registerRequest,
    verifyRegister,
    generateResetPasswordOTP,
    resetPasswordwithOTP,
    generateLoginOTP,
    logInWithOTP,
    handleGoogleSignIn,
    loading,
    error,
  } = useAuth();
  const [step, setStep] = useState<AuthStep>(AUTH_STEPS[0]);
  const [userName, setUserName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const goTo = (next: AuthStep) => {
    setFormError(null);
    setStep(next);
  };
  const handleSubmitLogIn = async (): Promise<void> => {
    await login(email, password);
  };

  const handleSubmitRegister = async (): Promise<void> => {
    if (password !== confirmPassword) {
      setFormError("Passwords don't match.");
      return;
    }
    setFormError(null);
    setSubmitting(true);
    try {
      const response = await registerRequest(userName, email, password);
      if (response == null) {
        setFormError("Registration failed. Please try again.");
        return;
      }
      goTo("enterOTPtoVerifyEmailAndLogIn");
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegisterOTP = async (): Promise<void> => {
    if (otp.length < 6) {
      setFormError("Please enter the 6-digit code.");
      return;
    }
    setFormError(null);
    setSubmitting(true);
    try {
      const ok = await verifyRegister(email, otp);
      if (!ok) {
        setFormError("That code didn't work. Please try again.");
        return;
      }
      setOtp("");
    } finally {
      setSubmitting(false);
    }
  };

  // No dedicated resend endpoint in the hook, so this re-runs registerRequest.
  const handleResendRegisterOTP = async (): Promise<void> => {
    setFormError(null);
    setSubmitting(true);
    try {
      const response = await registerRequest(userName, email, password);
      if (response == null) {
        setFormError("Couldn't resend the code. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendLogInOTP = async (): Promise<void> => {
    setFormError(null);
    setSubmitting(true);
    try {
      const ok = await generateLoginOTP(email);
      if (!ok) {
        setFormError("Couldn't send the code. Please try again.");
        return;
      }
      goTo("enterLogInOTP");
    } finally {
      setSubmitting(false);
    }
  };

  // logInWithOTP signs the user in and redirects on success.
  const handleEnterLogInOTP = async (): Promise<void> => {
    setFormError(null);
    setSubmitting(true);
    try {
      const ok = await logInWithOTP(email, otp);
      if (!ok) {
        setFormError("That code didn't work. Please try again.");
        return;
      }
      setOtp("");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendResetPasswordOTP = async (): Promise<void> => {
    setFormError(null);
    setSubmitting(true);
    try {
      const ok = await generateResetPasswordOTP(email);
      if (!ok) {
        setFormError("Couldn't send the code. Please try again.");
        return;
      }
      goTo("enterPasswordResetOTP");
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetPasswordOTP = async (): Promise<void> => {
    if (newPassword !== confirmNewPassword) {
      setFormError("Passwords don't match.");
      return;
    }
    setFormError(null);
    setSubmitting(true);
    try {
      const ok = await resetPasswordwithOTP(email, otp, newPassword);
      if (!ok) {
        setFormError("That code didn't work. Please try again.");
        return;
      }
      setOtp("");
      setNewPassword("");
      setConfirmNewPassword("");
      goTo("login");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (
    e: React.SyntheticEvent<HTMLFormElement>,
  ): Promise<void> => {
    e.preventDefault();
    switch (step) {
      case "login":
        await handleSubmitLogIn();
        break;
      case "register":
        await handleSubmitRegister();
        break;
      case "getLogInOTP":
        await handleSendLogInOTP();
        break;
      case "getPasswordResetOTP":
        await handleSendResetPasswordOTP();
        break;
      case "enterLogInOTP":
        await handleEnterLogInOTP();
        break;
      case "enterPasswordResetOTP":
        await handleResetPasswordOTP();
        break;
      case "enterOTPtoVerifyEmailAndLogIn":
        await handleRegisterOTP();
        break;
    }
  };

  const { title, subtitle } = STEP_COPY[step];
  const isBusy = step === "login" ? loading : submitting;
  const shownError = step === "login" ? error : formError;

  const renderStep = () => {
    switch (step) {
      case "login":
        return (
          <LoginStep
            email={email}
            setEmail={setEmail}
            password={password}
            setPassword={setPassword}
            goTo={goTo}
          />
        );
      case "register":
        return (
          <RegisterStep
            userName={userName}
            setUserName={setUserName}
            email={email}
            setEmail={setEmail}
            password={password}
            setPassword={setPassword}
            confirmPassword={confirmPassword}
            setConfirmPassword={setConfirmPassword}
          />
        );
      case "enterOTPtoVerifyEmailAndLogIn":
        return (
          <VerifyRegisterOtpStep
            otp={otp}
            setOtp={setOtp}
            onResend={handleResendRegisterOTP}
            submitting={submitting}
          />
        );
      case "getLogInOTP":
        return <RequestLogInOtpStep email={email} setEmail={setEmail} />;
      case "enterLogInOTP":
        return (
          <EnterLogInOtpStep
            otp={otp}
            setOtp={setOtp}
            onResend={handleSendLogInOTP}
            submitting={submitting}
          />
        );
      case "getPasswordResetOTP":
        return <RequestPasswordResetStep email={email} setEmail={setEmail} />;
      case "enterPasswordResetOTP":
        return (
          <ResetPasswordStep
            otp={otp}
            setOtp={setOtp}
            newPassword={newPassword}
            setNewPassword={setNewPassword}
            confirmNewPassword={confirmNewPassword}
            setConfirmNewPassword={setConfirmNewPassword}
            onResend={handleSendResetPasswordOTP}
            submitting={submitting}
          />
        );
      default:
        return null;
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-[#0A0A0F] p-4">
      <div className="pointer-events-none fixed inset-0 -z-10 bg-[radial-gradient(circle_at_top,#12121A,#0A0A0F)]" />
      <div className="pointer-events-none absolute -z-10 h-80 w-80 rounded-full bg-violet-500/20 blur-3xl" />
      <div className="w-full max-w-sm">
        <div className="rounded-xl border border-white/10 bg-white/5 p-6 shadow-2xl shadow-black/40 backdrop-blur-xl sm:p-8">
          {step !== "login" && <BackToLogin onClick={() => goTo("login")} />}
          <p className="text-center text-2xl font-semibold text-zinc-100">
            {title}
          </p>
          <p className="mb-6 mt-1 text-center text-sm text-zinc-400">
            {subtitle(email)}
          </p>
          <form
            key={step}
            onSubmit={handleSubmit}
            className="flex flex-col gap-4"
          >
            {renderStep()}
            <SubmitButton label={SUBMIT_LABEL[step]} busy={isBusy} />
            <ErrorText message={shownError} />
          </form>
          {(step === "login" || step === "register") && (
            <AuthFooter
              mode={step}
              onSwitch={() => goTo(step === "login" ? "register" : "login")}
              onGoogleClick={handleGoogleSignIn}
            />
          )}
        </div>
      </div>
    </div>
  );
}
