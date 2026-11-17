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
    const data = await login(email, password);
    console.log(data);
  };

  const handleSubmitRegister = async (): Promise<void> => {
    if (password !== confirmPassword) {
      setFormError("Passwords don't match.");
      return;
    }
    setFormError(null);
    setSubmitting(true);
    try {
      let response = await registerRequest(userName, email, password);
      if (response == null) {
        alert("Something went wrong");
      } else {
        console.log(response);
        goTo("enterOTPtoVerifyEmailAndLogIn");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegisterOTP = async (): Promise<void> => {
    if (otp.length < 5) {
      console.log("OTP Length should be 6");
      return;
    }
    try {
      let response = await verifyRegister(email, otp);
      if (response == null) {
        alert("Something went Wrong");
      } else {
        goTo("login");
        console.log(response);
      }
    } catch (error) {
      console.log(error);
    }
  };

  const handleSendLogInOTP = async (): Promise<void> => {
    setFormError(null);
    setSubmitting(true);
    try {
      // TODO: call your API to email a verification code to `email`
      goTo("enterLogInOTP");
    } catch {
      setFormError("Couldn't send the code. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendResetPasswordOTP = async (): Promise<void> => {
    setFormError(null);
    setSubmitting(true);
    try {
      // TODO: call your API to email a password-reset code to `email`
      goTo("enterPasswordResetOTP");
    } catch {
      setFormError("Couldn't send the code. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleEnterLogInOTP = async (): Promise<void> => {
    setFormError(null);
    setSubmitting(true);
    try {
      // TODO: call your API to verify `otp` for `email`, then sign the user in
      setOtp("");
      goTo("login");
    } catch {
      setFormError("That code didn't work. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendResetRegisterOTP = async (): Promise<void> => {};

  const handleResetPasswordOTP = async (): Promise<void> => {
    if (newPassword !== confirmNewPassword) {
      setFormError("Passwords don't match.");
      return;
    }
    setFormError(null);
    setSubmitting(true);
    try {
      // TODO: call your API to verify `otp` and set the new password for `email`
      setOtp("");
      setNewPassword("");
      setConfirmNewPassword("");
      goTo("login");
    } catch {
      setFormError("That code didn't work. Please try again.");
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
        handleSubmitLogIn();
        break;
      case "register":
        handleSubmitRegister();
        break;
      case "getLogInOTP":
        handleSendLogInOTP();
        break;
      case "getPasswordResetOTP":
        handleSendResetPasswordOTP();
        break;
      case "enterLogInOTP":
        handleEnterLogInOTP();
        break;
      case "enterPasswordResetOTP":
        handleResetPasswordOTP();
        break;
      case "enterOTPtoVerifyEmailAndLogIn":
        handleRegisterOTP();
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
            onResend={handleSendResetRegisterOTP}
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

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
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
