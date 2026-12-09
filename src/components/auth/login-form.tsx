"use client";

import {
  EnvelopeSimpleIcon,
  ArrowRightIcon,
  EyeIcon,
  EyeSlashIcon,
  LockSimpleIcon,
} from "@phosphor-icons/react";
import { zodResolver } from "@hookform/resolvers/zod";
import { motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { startTransition, useActionState, useEffect, useState } from "react";
import { useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { AuthEntrance } from "@/components/auth/auth-entrance";
import { Input } from "@/components/ui/input";
import {
  INITIAL_AUTH_ACTION_STATE,
  signInAction,
} from "@/features/auth";
import {
  loginFormSchema,
  type LoginFormValues,
} from "@/features/auth/form-schemas";
import { cn } from "@/lib/utils";
import type { AuthTab } from "@/components/auth/auth-types";

type LoginFormProps = {
  redirectTo?: string;
  onTabChange?: (tab: AuthTab) => void;
  audience?: "survivor" | "organisation" | "lawyer";
};

export function LoginForm({ redirectTo, onTabChange, audience = "survivor" }: LoginFormProps) {
  const [showPassword, setShowPassword] = useState(false);
  const shouldReduceMotion = useReducedMotion();
  const [state, formAction, isPending] = useActionState(
    signInAction,
    INITIAL_AUTH_ACTION_STATE,
  );
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginFormSchema),
    mode: "onBlur",
    defaultValues: { email: "", password: "" },
  });

  useEffect(() => {
    const emailError = state.fieldErrors?.email?.[0];
    const passwordError = state.fieldErrors?.password?.[0];

    if (emailError) setError("email", { type: "server", message: emailError });
    if (passwordError) {
      setError("password", { type: "server", message: passwordError });
    }
  }, [setError, state]);

  const onSubmit = handleSubmit((values) => {
    const formData = new FormData();
    formData.set("email", values.email);
    formData.set("password", values.password);
    if (audience !== "survivor") formData.set("audience", audience);
    if (redirectTo) formData.set("redirectTo", redirectTo);
    startTransition(() => formAction(formData));
  });

  return (
    <div className="w-full">
      <AuthEntrance delay={0.16} duration={0.4}>
        <h1 className={cn(
          "font-semibold tracking-[-0.02em] text-foreground",
          audience === "lawyer" || audience === "organisation" ? "font-heading text-[2.7rem] leading-tight font-semibold" : "text-[1.35rem]",
        )}>
          {audience === "organisation"
            ? "Organisation sign in"
            : audience === "lawyer"
              ? "Welcome Back"
              : "Welcome"}
        </h1>
        <p className={cn(
          "mt-1.5 text-muted-foreground",
          audience === "lawyer" || audience === "organisation"
            ? "max-w-[44ch] text-[1.25rem] leading-[1.4]"
            : "max-w-[31ch] text-sm leading-[1.35]",
        )}>
          {audience === "organisation"
            ? "Sign in to your organisation account to coordinate cases, manage operations, and help deliver fairer, more efficient justice."
            : audience === "lawyer"
              ? "Access your legal workspace to review cases, evidence, and survivor updates securely."
              : "A safe, private space to share your experience and access the support you deserve."}
        </p>
      </AuthEntrance>

      {audience === "survivor" ? <AuthEntrance delay={0.23} duration={0.36}>
        <nav role="tablist" aria-label="Authentication options" className="mt-5 grid grid-cols-2 border-b border-border">
          <button
            id="login-tab"
            type="button"
            role="tab"
            aria-selected="true"
            aria-controls="login-panel"
            className="border-b-[3px] border-brand-primary pb-2 text-center text-sm font-semibold text-brand-primary"
          >
            Login
          </button>
          <button
            id="register-tab"
            type="button"
            role="tab"
            aria-selected="false"
            aria-controls="register-panel"
            onClick={() => onTabChange?.("register")}
            className="pb-2 text-center text-sm font-medium text-muted-foreground transition-colors hover:text-brand-primary"
          >
            Create Account
          </button>
        </nav>
      </AuthEntrance> : audience === "lawyer" || audience === "organisation" ? <AuthEntrance delay={0.23} duration={0.36}>
        <div className="mt-8 flex items-center gap-4 text-center text-lg font-semibold text-brand-primary">
          <span aria-hidden="true" className="h-0.5 flex-1 bg-brand-primary" />
          <span>{audience === "organisation" ? "Organisation Login" : "Legal Advisor Login"}</span>
          <span aria-hidden="true" className="h-0.5 flex-1 bg-brand-primary" />
        </div>
      </AuthEntrance> : null}

      {audience === "lawyer" ? <p className="mt-4 text-center text-sm text-muted-foreground">New to Justice Intake? <Link href="/login/lawyer?tab=register" className="font-semibold text-brand-primary underline underline-offset-4">Create a lawyer account</Link></p> : null}

      <form method="post" onSubmit={onSubmit} noValidate className={cn("mt-4 space-y-3.5", (audience === "lawyer" || audience === "organisation") && "mt-5 space-y-4")}>
        <FormEntrance delay={0.3} shouldReduceMotion={shouldReduceMotion}>
          <label htmlFor="email" className={cn("block font-medium text-foreground", audience === "lawyer" || audience === "organisation" ? "text-base" : "text-xs")}>
            Email Address
          </label>
          <div className="relative">
            <EnvelopeSimpleIcon
              aria-hidden="true"
              className={cn(
                "pointer-events-none absolute top-1/2 -translate-y-1/2 text-muted-foreground",
                audience === "lawyer" || audience === "organisation" ? "left-5 size-5" : "left-3 size-4",
              )}
            />
            <Input
              id="email"
              type="email"
              autoComplete="email"
              inputMode="email"
              placeholder="Enter your email"
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? "email-error" : undefined}
              className={cn(
                audience === "lawyer" || audience === "organisation" ? "h-[50px] pl-12 text-base" : "h-10 pl-9 text-sm",
              )}
              {...register("email")}
            />
          </div>
          {errors.email?.message ? (
            <p id="email-error" role="alert" className="text-xs text-destructive">
              {errors.email.message}
            </p>
          ) : null}
        </FormEntrance>

        <FormEntrance delay={0.36} shouldReduceMotion={shouldReduceMotion}>
          <label htmlFor="password" className={cn("block font-medium text-foreground", audience === "lawyer" || audience === "organisation" ? "text-base" : "text-xs")}>
            Password
          </label>
          <div className="relative">
            <LockSimpleIcon
              aria-hidden="true"
              className={cn(
                "pointer-events-none absolute top-1/2 -translate-y-1/2 text-muted-foreground",
                audience === "lawyer" || audience === "organisation" ? "left-5 size-5" : "left-3 size-4",
              )}
            />
            <Input
              id="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Enter your password"
              aria-invalid={Boolean(errors.password)}
              aria-describedby={errors.password ? "password-error" : undefined}
              className={cn(
                audience === "lawyer" || audience === "organisation" ? "h-[50px] px-12 text-base" : "h-10 px-9 text-sm",
              )}
              {...register("password")}
            />
            <button
              type="button"
              onClick={() => setShowPassword((visible) => !visible)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              aria-pressed={showPassword}
              className="absolute right-1 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              {showPassword ? (
                <EyeSlashIcon aria-hidden="true" />
              ) : (
                <EyeIcon aria-hidden="true" />
              )}
            </button>
          </div>
          {errors.password?.message ? (
            <p id="password-error" role="alert" className="text-xs text-destructive">
              {errors.password.message}
            </p>
          ) : null}
        </FormEntrance>

        {state.status === "error" && state.message ? (
          <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-xs leading-relaxed text-destructive">
            {state.message}
          </p>
        ) : null}

        <FormEntrance delay={0.42} shouldReduceMotion={shouldReduceMotion}>
        <Button type="submit" size="lg" disabled={isPending} className={cn("mt-1 w-full", (audience === "lawyer" || audience === "organisation") && "h-[56px]")}>
            {isPending ? "Logging in..." : audience === "lawyer" || audience === "organisation" ? <>Login <ArrowRightIcon aria-hidden="true" /></> : "Login"}
          </Button>
        </FormEntrance>

        <FormEntrance delay={0.48} shouldReduceMotion={shouldReduceMotion}>
          <div className="text-right">
          <Link
            href="/forgot-password"
            className="text-sm font-medium text-brand-primary underline-offset-4 hover:underline"
          >
            Forgot password?
          </Link>
          </div>
        </FormEntrance>
      </form>
    </div>
  );
}

type FormEntranceProps = {
  children: React.ReactNode;
  delay: number;
  shouldReduceMotion: boolean | null;
};

function FormEntrance({ children, delay, shouldReduceMotion }: FormEntranceProps) {
  return (
    <motion.div
      initial={
        shouldReduceMotion
          ? { opacity: 0.88 }
          : { opacity: 0, transform: "translate3d(0, 10px, 0)" }
      }
      animate={{ opacity: 1, transform: "translate3d(0, 0, 0)" }}
      transition={
        shouldReduceMotion
          ? { duration: 0.2, ease: [0.23, 1, 0.32, 1] }
          : { delay, duration: 0.32, ease: [0.23, 1, 0.32, 1] }
      }
    >
      {children}
    </motion.div>
  );
}
