"use client";

import {
  ArrowLeftIcon,
  CheckCircleIcon,
  EnvelopeSimpleIcon,
  EyeIcon,
  EyeSlashIcon,
  KeyIcon,
  LockSimpleIcon,
} from "@phosphor-icons/react";
import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import {
  startTransition,
  useActionState,
  useEffect,
  useState,
} from "react";
import { useForm, type UseFormRegisterReturn } from "react-hook-form";

import { AuthEntrance } from "@/components/auth/auth-entrance";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  INITIAL_AUTH_ACTION_STATE,
  confirmPasswordResetAction,
  requestPasswordResetAction,
} from "@/features/auth";
import {
  passwordResetConfirmFormSchema,
  passwordResetRequestFormSchema,
  type PasswordResetConfirmFormValues,
  type PasswordResetRequestFormValues,
} from "@/features/auth/form-schemas";

type RecoveryStep = "request" | "confirm" | "complete";

export function ForgotPasswordForm() {
  const [step, setStep] = useState<RecoveryStep>("request");
  const [email, setEmail] = useState("");
  const [submittedEmail, setSubmittedEmail] = useState("");
  const [requestState, requestAction, isRequestPending] = useActionState(
    requestPasswordResetAction,
    INITIAL_AUTH_ACTION_STATE,
  );
  const [confirmState, confirmAction, isConfirmPending] = useActionState(
    confirmPasswordResetAction,
    INITIAL_AUTH_ACTION_STATE,
  );
  const requestForm = useForm<PasswordResetRequestFormValues>({
    resolver: zodResolver(passwordResetRequestFormSchema),
    mode: "onBlur",
    defaultValues: { email: "" },
  });
  const confirmForm = useForm<PasswordResetConfirmFormValues>({
    resolver: zodResolver(passwordResetConfirmFormSchema),
    mode: "onBlur",
    defaultValues: { otp: "", newPassword: "", confirmPassword: "" },
  });

  useEffect(() => {
    const emailError = requestState.fieldErrors?.email?.[0];
    if (emailError) {
      requestForm.setError("email", {
        type: "server",
        message: emailError,
      });
    }

    if (
      requestState.status !== "success" ||
      !submittedEmail ||
      isRequestPending
    ) {
      return;
    }

    const frame = requestAnimationFrame(() => {
      setEmail(submittedEmail);
      setSubmittedEmail("");
      setStep("confirm");
    });

    return () => cancelAnimationFrame(frame);
  }, [isRequestPending, requestForm, requestState, submittedEmail]);

  useEffect(() => {
    const otpError = confirmState.fieldErrors?.otp?.[0];
    const passwordError = confirmState.fieldErrors?.newPassword?.[0];

    if (otpError) {
      confirmForm.setError("otp", { type: "server", message: otpError });
    }
    if (passwordError) {
      confirmForm.setError("newPassword", {
        type: "server",
        message: passwordError,
      });
    }

    if (confirmState.status !== "success") return;

    const frame = requestAnimationFrame(() => setStep("complete"));
    return () => cancelAnimationFrame(frame);
  }, [confirmForm, confirmState]);

  const submitRequest = requestForm.handleSubmit((values) => {
    const normalizedEmail = values.email.trim().toLowerCase();
    const formData = new FormData();
    formData.set("email", normalizedEmail);
    startTransition(() => {
      setSubmittedEmail(normalizedEmail);
      requestAction(formData);
    });
  });

  const submitConfirmation = confirmForm.handleSubmit((values) => {
    const formData = new FormData();
    formData.set("email", email);
    formData.set("otp", values.otp.trim());
    formData.set("newPassword", values.newPassword);
    startTransition(() => confirmAction(formData));
  });

  const resendCode = () => {
    if (!email || isRequestPending) return;
    const formData = new FormData();
    formData.set("email", email);
    startTransition(() => {
      setSubmittedEmail(email);
      requestAction(formData);
    });
  };

  if (step === "complete") {
    return (
      <AuthEntrance className="w-full text-center" duration={0.4}>
        <span className="mx-auto flex size-14 items-center justify-center rounded-full bg-[color-mix(in_srgb,var(--brand-success)_14%,transparent)] text-brand-success">
          <CheckCircleIcon aria-hidden="true" className="size-8" weight="fill" />
        </span>
        <h1 className="mt-5 text-[1.35rem] font-semibold tracking-[-0.02em] text-foreground">
          Password updated
        </h1>
        <p className="mx-auto mt-2 max-w-[34ch] text-sm leading-[1.45] text-muted-foreground">
          Your password has been changed successfully. You can now log in with
          your new password.
        </p>
        <Button
          render={<Link href="/login" />}
          nativeButton={false}
          size="lg"
          className="mt-7 w-full"
        >
          Return to Login
        </Button>
      </AuthEntrance>
    );
  }

  if (step === "confirm") {
    return (
      <div className="w-full">
        <AuthEntrance delay={0.08} duration={0.38}>
          <button
            type="button"
            onClick={() => {
              setEmail("");
              setSubmittedEmail("");
              setStep("request");
            }}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-primary underline-offset-4 hover:underline"
          >
            <ArrowLeftIcon aria-hidden="true" />
            Change email
          </button>
          <h1 className="mt-5 text-[1.35rem] font-semibold tracking-[-0.02em] text-foreground">
            Check your email
          </h1>
          <p className="mt-1.5 max-w-[38ch] text-sm leading-[1.45] text-muted-foreground">
            Enter the verification code sent to <strong className="font-semibold text-foreground">{email}</strong>, then choose a new password.
          </p>
        </AuthEntrance>

        <form onSubmit={submitConfirmation} noValidate className="mt-6 space-y-4">
          <AuthEntrance delay={0.14} duration={0.32}>
            <label htmlFor="reset-code" className="block text-xs font-medium text-foreground">
              Verification Code
            </label>
            <div className="relative mt-1.5">
              <KeyIcon aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="reset-code"
                autoComplete="one-time-code"
                inputMode="numeric"
                maxLength={10}
                placeholder="Enter your code"
                aria-invalid={Boolean(confirmForm.formState.errors.otp)}
                aria-describedby={confirmForm.formState.errors.otp ? "reset-code-error" : undefined}
                className="h-10 pl-9 font-mono text-sm tracking-[0.18em]"
                {...confirmForm.register("otp")}
              />
            </div>
            <FieldError id="reset-code-error" message={confirmForm.formState.errors.otp?.message} />
          </AuthEntrance>

          <AuthEntrance delay={0.2} duration={0.32}>
            <PasswordField
              id="new-password"
              label="New Password"
              placeholder="Enter your new password"
              error={confirmForm.formState.errors.newPassword?.message}
              inputProps={confirmForm.register("newPassword")}
            />
          </AuthEntrance>

          <AuthEntrance delay={0.26} duration={0.32}>
            <PasswordField
              id="confirm-new-password"
              label="Confirm New Password"
              placeholder="Confirm your new password"
              error={confirmForm.formState.errors.confirmPassword?.message}
              inputProps={confirmForm.register("confirmPassword")}
            />
          </AuthEntrance>

          {confirmState.status === "error" && confirmState.message ? (
            <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-xs leading-relaxed text-destructive">
              {confirmState.message}
            </p>
          ) : null}

          <AuthEntrance delay={0.32} duration={0.32}>
            <Button type="submit" size="lg" disabled={isConfirmPending} className="w-full">
              {isConfirmPending ? "Updating password…" : "Update Password"}
            </Button>
          </AuthEntrance>

          <AuthEntrance delay={0.38} duration={0.32}>
            <div className="text-center text-xs text-muted-foreground">
              <p>
                Didn&apos;t receive the code?{" "}
                <button
                  type="button"
                  onClick={resendCode}
                  disabled={isRequestPending}
                  className="font-semibold text-brand-primary underline-offset-4 hover:underline disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isRequestPending ? "Sending…" : "Resend code"}
                </button>
              </p>
              {requestState.status === "error" && requestState.message ? (
                <p role="alert" className="mt-2 text-destructive">
                  {requestState.message}
                </p>
              ) : null}
              {requestState.status === "success" && requestState.message ? (
                <p role="status" aria-live="polite" className="mt-2 text-brand-success">
                  {requestState.message}
                </p>
              ) : null}
            </div>
          </AuthEntrance>
        </form>
      </div>
    );
  }

  return (
    <div className="w-full">
      <AuthEntrance delay={0.08} duration={0.38}>
        <Link href="/login" className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-primary underline-offset-4 hover:underline">
          <ArrowLeftIcon aria-hidden="true" />
          Back to login
        </Link>
        <h1 className="mt-5 text-[1.35rem] font-semibold tracking-[-0.02em] text-foreground">
          Forgot your password?
        </h1>
        <p className="mt-1.5 max-w-[38ch] text-sm leading-[1.45] text-muted-foreground">
          Enter the email connected to your account and we&apos;ll send you a
          verification code.
        </p>
      </AuthEntrance>

      <form onSubmit={submitRequest} noValidate className="mt-6 space-y-4">
        <AuthEntrance delay={0.14} duration={0.32}>
          <label htmlFor="recovery-email" className="block text-xs font-medium text-foreground">
            Email Address
          </label>
          <div className="relative mt-1.5">
            <EnvelopeSimpleIcon aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="recovery-email"
              type="email"
              autoComplete="email"
              inputMode="email"
              spellCheck={false}
              placeholder="Enter your email"
              aria-invalid={Boolean(requestForm.formState.errors.email)}
              aria-describedby={requestForm.formState.errors.email ? "recovery-email-error" : undefined}
              className="h-10 pl-9 text-sm"
              {...requestForm.register("email")}
            />
          </div>
          <FieldError id="recovery-email-error" message={requestForm.formState.errors.email?.message} />
        </AuthEntrance>

        {requestState.status === "error" && requestState.message ? (
          <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-xs leading-relaxed text-destructive">
            {requestState.message}
          </p>
        ) : null}

        <AuthEntrance delay={0.2} duration={0.32}>
          <Button type="submit" size="lg" disabled={isRequestPending} className="w-full">
            {isRequestPending ? "Sending code…" : "Send Verification Code"}
          </Button>
        </AuthEntrance>
      </form>
    </div>
  );
}

type PasswordFieldProps = {
  id: string;
  label: string;
  placeholder: string;
  error?: string;
  inputProps: UseFormRegisterReturn;
};

function PasswordField({ id, label, placeholder, error, inputProps }: PasswordFieldProps) {
  const [visible, setVisible] = useState(false);
  const errorId = `${id}-error`;

  return (
    <>
      <label htmlFor={id} className="block text-xs font-medium text-foreground">
        {label}
      </label>
      <div className="relative mt-1.5">
        <LockSimpleIcon aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          id={id}
          type={visible ? "text" : "password"}
          autoComplete="new-password"
          placeholder={placeholder}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
          className="h-10 px-9 text-sm"
          {...inputProps}
        />
        <button
          type="button"
          onClick={() => setVisible((current) => !current)}
          aria-label={visible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
          aria-pressed={visible}
          className="absolute top-1/2 right-1 flex size-8 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          {visible ? <EyeSlashIcon aria-hidden="true" /> : <EyeIcon aria-hidden="true" />}
        </button>
      </div>
      <FieldError id={errorId} message={error} />
    </>
  );
}

function FieldError({ id, message }: { id: string; message?: string }) {
  return message ? (
    <p id={id} role="alert" className="mt-1 text-xs text-destructive">
      {message}
    </p>
  ) : null;
}
