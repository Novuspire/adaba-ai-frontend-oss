"use client";

import {
  EnvelopeSimpleIcon,
  EyeIcon,
  EyeSlashIcon,
  LockSimpleIcon,
} from "@phosphor-icons/react";
import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { startTransition, useActionState, useEffect, useState } from "react";
import { useForm, type UseFormRegisterReturn } from "react-hook-form";

import { AuthEntrance } from "@/components/auth/auth-entrance";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { INITIAL_AUTH_ACTION_STATE, signUpAction } from "@/features/auth";
import {
  registerFormSchema,
  type RegisterFormValues,
} from "@/features/auth/form-schemas";
import type { AuthTab } from "@/components/auth/auth-types";

type RegisterFormProps = {
  onTabChange: (tab: AuthTab) => void;
  audience?: "survivor" | "lawyer";
};

export function RegisterForm({ onTabChange, audience = "survivor" }: RegisterFormProps) {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [state, formAction, isPending] = useActionState(
    signUpAction,
    INITIAL_AUTH_ACTION_STATE,
  );
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerFormSchema),
    mode: "onBlur",
    defaultValues: {
      firstName: "",
      lastName: "",
      survivorAlias: "",
      email: "",
      password: "",
      confirmPassword: "",
      acceptedTerms: false,
    },
  });

  useEffect(() => {
    const fieldErrors = state.fieldErrors;
    const fields = ["firstName", "lastName", "survivorAlias", "email", "password", "confirmPassword"] as const;

    fields.forEach((field) => {
      const message = fieldErrors?.[field]?.[0];
      if (message) setError(field, { type: "server", message });
    });
  }, [setError, state.fieldErrors]);

  const onSubmit = handleSubmit((values) => {
    if (audience === "lawyer" && (values.password.length < 10 || new TextEncoder().encode(values.password).length > 72)) {
      setError("password", { message: "Use at least 10 characters and no more than 72 bytes." });
      return;
    }
    const formData = new FormData();
    formData.set("audience", audience);
    formData.set("acceptedTerms", String(values.acceptedTerms));
    formData.set("firstName", values.firstName);
    formData.set("lastName", values.lastName);
    if (audience === "survivor" && values.survivorAlias) formData.set("survivorAlias", values.survivorAlias);
    formData.set("email", values.email);
    formData.set("password", values.password);
    formData.set("confirmPassword", values.confirmPassword);
    startTransition(() => formAction(formData));
  });

  return (
    <div className="w-full">
      <AuthEntrance delay={0.16} duration={0.4}>
        <h1 className="text-[1.35rem] font-semibold tracking-[-0.02em] text-foreground">
          {audience === "lawyer" ? "Create your lawyer account" : "Welcome"}
        </h1>
        <p className="mt-1.5 max-w-[31ch] text-sm leading-[1.35] text-muted-foreground">
          {audience === "lawyer" ? "Complete your professional profile after registration to receive case assignments." : "A safe, private space to share your experience and access the support you deserve."}
        </p>
      </AuthEntrance>

      <AuthEntrance delay={0.23} duration={0.36}>
        <nav role="tablist" aria-label="Authentication options" className="mt-5 grid grid-cols-2 border-b border-border">
          <button
            id="login-tab"
            type="button"
            role="tab"
            aria-selected="false"
            aria-controls="login-panel"
            onClick={() => onTabChange("login")}
            className="pb-2 text-center text-sm font-medium text-muted-foreground transition-colors hover:text-brand-primary"
          >
            Login
          </button>
          <button
            id="register-tab"
            type="button"
            role="tab"
            aria-selected="true"
            aria-controls="register-panel"
            className="border-b-[3px] border-brand-primary pb-2 text-center text-sm font-semibold text-brand-primary"
          >
            Create Account
          </button>
        </nav>
      </AuthEntrance>

      <form onSubmit={onSubmit} noValidate className="mt-4 space-y-2.5">
        <AuthEntrance delay={0.3} duration={0.32}>
          <label className="block text-xs font-medium text-foreground" htmlFor="first-name">
            Full Name
          </label>
          <div className="mt-1.5 grid grid-cols-2 gap-1.5">
            <Input
              id="first-name"
              aria-label="First name"
              autoComplete="given-name"
              placeholder="First name"
              aria-invalid={Boolean(errors.firstName)}
              aria-describedby={errors.firstName ? "first-name-error" : undefined}
              className="h-9 px-3 text-sm"
              {...register("firstName")}
            />
            <Input
              id="last-name"
              aria-label="Last name"
              autoComplete="family-name"
              placeholder="Last name"
              aria-invalid={Boolean(errors.lastName)}
              aria-describedby={errors.lastName ? "last-name-error" : undefined}
              className="h-9 px-3 text-sm"
              {...register("lastName")}
            />
          </div>
          {errors.firstName?.message || errors.lastName?.message ? (
            <p id="first-name-error" role="alert" className="mt-1 text-xs text-destructive">
              {errors.firstName?.message ?? errors.lastName?.message}
            </p>
          ) : null}
        </AuthEntrance>

        {audience === "survivor" ? (
          <AuthEntrance delay={0.33} duration={0.32}>
            <label className="block text-xs font-medium text-foreground" htmlFor="register-alias">
              Alias <span className="font-normal text-muted-foreground">(optional)</span>
            </label>
            <Input
              id="register-alias"
              autoComplete="nickname"
              maxLength={120}
              aria-invalid={Boolean(errors.survivorAlias)}
              aria-describedby={errors.survivorAlias ? "register-alias-hint register-alias-error" : "register-alias-hint"}
              className="mt-1.5 h-9 px-3 text-sm"
              {...register("survivorAlias")}
            />
            <p id="register-alias-hint" className="mt-1 text-xs text-muted-foreground">
              Staff will see this name on your reports.
            </p>
            {errors.survivorAlias?.message ? (
              <p id="register-alias-error" role="alert" className="mt-1 text-xs text-destructive">{errors.survivorAlias.message}</p>
            ) : null}
          </AuthEntrance>
        ) : null}

        <AuthEntrance delay={0.36} duration={0.32}>
          <label className="block text-xs font-medium text-foreground" htmlFor="register-email">
            Email Address
          </label>
          <div className="relative mt-1.5">
            <EnvelopeSimpleIcon aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="register-email"
              type="email"
              autoComplete="email"
              inputMode="email"
              placeholder="Enter your email"
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? "register-email-error" : undefined}
              className="h-9 pl-9 text-sm"
              {...register("email")}
            />
          </div>
          {errors.email?.message ? <p id="register-email-error" role="alert" className="mt-1 text-xs text-destructive">{errors.email.message}</p> : null}
        </AuthEntrance>

        <AuthEntrance delay={0.42} duration={0.32}>
          <PasswordField
            id="register-password"
            label="Password"
            placeholder="Enter your password"
            visible={showPassword}
            onVisibilityChange={() => setShowPassword((visible) => !visible)}
            error={errors.password?.message}
            inputProps={register("password")}
          />
        </AuthEntrance>

        <AuthEntrance delay={0.48} duration={0.32}>
          <PasswordField
            id="confirm-password"
            label="Confirm Password"
            placeholder="Confirm your password"
            visible={showConfirmation}
            onVisibilityChange={() => setShowConfirmation((visible) => !visible)}
            error={errors.confirmPassword?.message}
            inputProps={register("confirmPassword")}
          />
        </AuthEntrance>

        {state.status === "error" && state.message ? (
          <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-xs leading-relaxed text-destructive">
            {state.message}
          </p>
        ) : null}

        <AuthEntrance delay={0.54} duration={0.32}>
          <Button type="submit" size="lg" disabled={isPending} className="w-full">
            {isPending ? "Creating account..." : "Create account"}
          </Button>
        </AuthEntrance>

        <AuthEntrance delay={0.6} duration={0.32}>
          <label className="flex cursor-pointer items-start gap-2 text-[0.6875rem] leading-4 text-foreground">
            <input
              type="checkbox"
              className="mt-0.5 size-3.5 rounded border-border accent-brand-primary"
              aria-invalid={Boolean(errors.acceptedTerms)}
              {...register("acceptedTerms")}
            />
            <span>
              I accept the <Link href="/privacy" className="font-semibold text-brand-primary underline underline-offset-2">Privacy Policy</Link> and <Link href="/terms" className="font-semibold text-brand-primary underline underline-offset-2">Terms of Use</Link>.
            </span>
          </label>
          {errors.acceptedTerms?.message ? <p role="alert" className="mt-1 text-xs text-destructive">{errors.acceptedTerms.message}</p> : null}
        </AuthEntrance>

      </form>
    </div>
  );
}

type PasswordFieldProps = {
  id: string;
  label: string;
  placeholder: string;
  visible: boolean;
  onVisibilityChange: () => void;
  error?: string;
  inputProps: UseFormRegisterReturn;
};

function PasswordField({ id, label, placeholder, visible, onVisibilityChange, error, inputProps }: PasswordFieldProps) {
  const errorId = `${id}-error`;

  return (
    <>
      <label className="block text-xs font-medium text-foreground" htmlFor={id}>{label}</label>
      <div className="relative mt-1.5">
        <LockSimpleIcon aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input id={id} type={visible ? "text" : "password"} autoComplete={id === "register-password" ? "new-password" : "new-password"} placeholder={placeholder} aria-invalid={Boolean(error)} aria-describedby={error ? errorId : undefined} className="h-9 px-9 text-sm" {...inputProps} />
        <button type="button" onClick={onVisibilityChange} aria-label={visible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`} aria-pressed={visible} className="absolute right-1 top-1/2 flex size-7 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground">
          {visible ? (
            <EyeSlashIcon aria-hidden="true" />
          ) : (
            <EyeIcon aria-hidden="true" />
          )}
        </button>
      </div>
      {error ? <p id={errorId} role="alert" className="mt-1 text-xs text-destructive">{error}</p> : null}
    </>
  );
}
