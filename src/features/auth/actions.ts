"use server";

import { redirect } from "next/navigation";

import { ApiError } from "@/lib/api/client";
import {
  LOGIN_PATH,
  SURVIVOR_REGISTRATION_PATH,
} from "@/lib/auth/constants";
import {
  canAccessDashboard,
  getAllowedPostLoginPath,
  getSafeRedirectPath,
  withResolvedRole,
} from "@/lib/auth/routing";
import {
  confirmPasswordReset,
  refreshAccessToken,
  requestPasswordReset,
  revokeSession,
  signIn,
  signUp,
} from "@/lib/auth/service";
import {
  clearAuthSession,
  getSessionTokens,
  setAuthSession,
  setRefreshedAccessToken,
} from "@/lib/auth/session";
import type {
  AuthActionField,
  AuthActionState,
} from "@/lib/auth/types";
import { survivorAliasSchema } from "./form-schemas";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function formValue(formData: FormData, names: string[], trim = true) {
  for (const name of names) {
    const value = formData.get(name);
    if (typeof value === "string") return trim ? value.trim() : value;
  }

  return "";
}

function validationError(
  fieldErrors: Partial<Record<AuthActionField, string[]>>,
): AuthActionState {
  return {
    status: "error",
    message: "Please check the highlighted fields.",
    fieldErrors,
  };
}

function actionError(error: unknown): AuthActionState {
  const fieldAliases: Record<string, AuthActionField> = {
    email: "email",
    password: "password",
    first_name: "firstName",
    last_name: "lastName",
    survivor_alias: "survivorAlias",
    confirm_password: "confirmPassword",
    otp: "otp",
    new_password: "newPassword",
  };
  const fieldErrors: Partial<Record<AuthActionField, string[]>> = {};

  if (error instanceof ApiError) {
    for (const [backendField, messages] of Object.entries(error.fieldErrors ?? {})) {
      const formField = fieldAliases[backendField];
      if (formField) fieldErrors[formField] = messages;
    }
  }

  return {
    status: "error",
    message:
      error instanceof ApiError
        ? error.message
        : "Something went wrong. Please try again.",
    ...(Object.keys(fieldErrors).length ? { fieldErrors } : {}),
  };
}

export async function signInAction(
  _previousState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const email = formValue(formData, ["email"]).toLowerCase();
  const password = formValue(formData, ["password"], false);
  const audience = formValue(formData, ["audience"]);
  const fieldErrors: Partial<Record<AuthActionField, string[]>> = {};

  if (!EMAIL_PATTERN.test(email)) fieldErrors.email = ["Enter a valid email address."];
  if (!password) fieldErrors.password = ["Enter your password."];
  if (Object.keys(fieldErrors).length) return validationError(fieldErrors);

  let destination: string;

  try {
    const response = await signIn({ email, password });
    const user = withResolvedRole(response.user);
    if (audience === "organisation" && !canAccessDashboard(user, "organisation", process.env.ADABA_DASHBOARD_OWNER_USER_ID)) {
      return { status: "error", message: "This account does not have organization access. Use the account's own sign-in page." };
    }
    if (audience === "lawyer" && !canAccessDashboard(user, "lawyer", process.env.ADABA_DASHBOARD_OWNER_USER_ID)) {
      return { status: "error", message: "This account does not have lawyer access. Use the account's assigned sign-in page." };
    }
    await setAuthSession({
      accessToken: response.access_token,
      refreshToken: response.refresh_token,
    });

    const requestedPath = getSafeRedirectPath(formData.get("redirectTo")) ?? getSafeRedirectPath(formData.get("returnTo"));
    destination = audience === "organisation"
      ? getAllowedPostLoginPath(user, requestedPath ?? "/organisation/dashboard", process.env.ADABA_DASHBOARD_OWNER_USER_ID)
      : audience === "lawyer"
        ? getAllowedPostLoginPath(user, requestedPath ?? "/legal/dashboard", process.env.ADABA_DASHBOARD_OWNER_USER_ID)
      : getAllowedPostLoginPath(user, requestedPath, process.env.ADABA_DASHBOARD_OWNER_USER_ID);
  } catch (error) {
    return actionError(error);
  }

  redirect(destination);
}

export async function signUpAction(
  _previousState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const isLawyer = formValue(formData, ["audience"]) === "lawyer";
  const email = formValue(formData, ["email"]).toLowerCase();
  const password = formValue(formData, ["password"], false);
  const confirmPassword = formValue(
    formData,
    ["confirmPassword", "confirm_password", "passwordConfirmation"],
    false,
  );
  const firstName = formValue(formData, ["firstName", "first_name"]);
  const lastName = formValue(formData, ["lastName", "last_name"]);
  const fieldErrors: Partial<Record<AuthActionField, string[]>> = {};
  const alias = survivorAliasSchema.safeParse(isLawyer ? "" : formValue(formData, ["survivorAlias"]));

  if (!EMAIL_PATTERN.test(email)) fieldErrors.email = ["Enter a valid email address."];
  if (!alias.success) fieldErrors.survivorAlias = alias.error.issues.map(issue => issue.message);
  if (password.length < 6) {
    fieldErrors.password = ["Password must contain at least 6 characters."];
  }
  if (confirmPassword && confirmPassword !== password) {
    fieldErrors.confirmPassword = ["Passwords do not match."];
  }
  if (isLawyer) {
    if (!firstName) fieldErrors.firstName = ["Enter your first name."];
    if (!lastName) fieldErrors.lastName = ["Enter your last name."];
    if (password.length < 10 || new TextEncoder().encode(password).length > 72) {
      fieldErrors.password = ["Use at least 10 characters and no more than 72 bytes."];
    }
    if (!confirmPassword) fieldErrors.confirmPassword = ["Confirm your password."];
    if (formData.get("acceptedTerms") !== "true") return { status: "error", message: "Please accept the Privacy Policy and Terms of Service." };
  }
  if (Object.keys(fieldErrors).length) return validationError(fieldErrors);

  try {
    const payload = {
      email,
      password,
      ...(firstName ? { first_name: firstName } : {}),
      ...(lastName ? { last_name: lastName } : {}),
      ...(alias.success && alias.data ? { survivor_alias: alias.data } : {}),
    };
    const response = isLawyer ? await signUp(payload, "lawyer") : await signUp(payload);
    await setAuthSession({
      accessToken: response.access_token,
      refreshToken: response.refresh_token,
    });
  } catch (error) {
    return actionError(error);
  }

  redirect(isLawyer ? "/legal/profile" : SURVIVOR_REGISTRATION_PATH);
}

export async function requestPasswordResetAction(
  _previousState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const email = formValue(formData, ["email"]).toLowerCase();

  if (!EMAIL_PATTERN.test(email)) {
    return validationError({ email: ["Enter a valid email address."] });
  }

  try {
    const response = await requestPasswordReset(email);
    return { status: "success", message: response.message };
  } catch (error) {
    return actionError(error);
  }
}

export async function confirmPasswordResetAction(
  _previousState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const email = formValue(formData, ["email"]).toLowerCase();
  const otp = formValue(formData, ["otp"]);
  const newPassword = formValue(
    formData,
    ["newPassword", "new_password"],
    false,
  );
  const fieldErrors: Partial<Record<AuthActionField, string[]>> = {};

  if (email && !EMAIL_PATTERN.test(email)) {
    fieldErrors.email = ["Enter a valid email address."];
  }
  if (otp.length < 4 || otp.length > 10) {
    fieldErrors.otp = ["Enter the verification code from your email."];
  }
  if (newPassword.length < 6) {
    fieldErrors.newPassword = ["Password must contain at least 6 characters."];
  }
  if (Object.keys(fieldErrors).length) return validationError(fieldErrors);

  try {
    const response = await confirmPasswordReset({
      ...(email ? { email } : {}),
      otp,
      new_password: newPassword,
    });

    return { status: "success", message: response.message };
  } catch (error) {
    return actionError(error);
  }
}

export async function refreshSessionAction() {
  const { refreshToken } = await getSessionTokens();
  if (!refreshToken) return false;

  try {
    const response = await refreshAccessToken(refreshToken);
    await setRefreshedAccessToken(response.access_token);
    return true;
  } catch {
    await clearAuthSession();
    return false;
  }
}

export async function logoutAction(formData?: FormData) {
  const { refreshToken } = await getSessionTokens();

  if (refreshToken) {
    try {
      await revokeSession(refreshToken);
    } catch {
      // Local credentials are still cleared if the backend is unavailable.
    }
  }

  await clearAuthSession();
  const audience = formData?.get("audience");
  redirect(
    audience === "organisation"
      ? "/login/organisation"
      : audience === "lawyer"
        ? "/login/lawyer"
        : LOGIN_PATH,
  );
}
