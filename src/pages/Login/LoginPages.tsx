import ThemeToggle from "@/components/Components/ThemeToggle";
import { useState } from "react";
import { Waypoints } from "lucide-react";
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
    <main className="grid min-h-dvh content-center gap-6 bg-background px-4 py-8 font-sans text-foreground lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:content-stretch lg:gap-0 lg:p-0">
      <div className="mx-auto w-full max-w-md lg:relative lg:flex lg:max-w-none lg:flex-col lg:justify-between lg:overflow-hidden lg:border-r lg:border-border lg:bg-card lg:p-12 xl:p-16">
        <div className="relative z-10 flex items-center gap-3 text-lg font-semibold tracking-tight">
          <span className="grid size-10 place-items-center rounded-lg border border-border bg-accent text-accent-foreground">
            <Waypoints aria-hidden="true" className="size-5" />
          </span>
          BridgeIn
        </div>
        <div aria-hidden="true" className="pointer-events-none absolute -right-36 top-1/2 hidden size-[30rem] -translate-y-1/2 rounded-full border border-border before:absolute before:inset-12 before:rounded-full before:border before:border-border after:absolute after:inset-24 after:rounded-full after:border after:border-border lg:block" />
        <div className="relative hidden max-w-sm pt-20 lg:block">
          <p className="text-4xl leading-tight font-semibold tracking-tight xl:text-5xl">Build your professional network.</p>
          <p className="mt-4 max-w-xs text-base leading-relaxed text-muted-foreground">Connect with peers, explore job opportunities, and prepare for interviews.</p>
        </div>
      </div>
      <div className="grid w-full place-items-center lg:p-10">
        <section aria-labelledby="auth-title" className="w-full max-w-md rounded-xl border border-border bg-card p-6 shadow-2xl backdrop-blur-xl sm:p-8">
          <div className="mb-2 flex justify-end">
            <ThemeToggle />
          </div>
          {step !== "login" && <BackToLogin onClick={() => goTo("login")} />}
          <h1 id="auth-title" className="text-3xl leading-tight font-semibold tracking-tight">
            {title}
          </h1>
          <p className="mt-2 mb-6 text-sm leading-relaxed break-words text-muted-foreground">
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
        </section>
      </div>
    </main>
  );
}
