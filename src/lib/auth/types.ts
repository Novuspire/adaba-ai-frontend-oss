export type UserRole = "survivor" | "lawyer" | "organisation";

export type AuthUser = {
  id: string;
  email: string;
  first_name: string | null;
  last_name: string | null;
  survivor_alias?: string | null;
  date_added: string;
  last_updated: string;
  role?: string | null;
};

export type UserWithRole = AuthUser & { role: UserRole };

export type SignUpPayload = {
  email: string;
  password: string;
  first_name?: string;
  last_name?: string;
  survivor_alias?: string;
};

export type SignInPayload = {
  email: string;
  password: string;
};

export type TokenResponse = {
  access_token: string;
  refresh_token: string;
  token_type: string;
  user: AuthUser;
};

export type TokenRefreshResponse = {
  access_token: string;
  token_type: string;
};

export type MessageResponse = { message: string };

export type AuthActionField =
  | "email"
  | "password"
  | "firstName"
  | "lastName"
  | "survivorAlias"
  | "confirmPassword"
  | "otp"
  | "newPassword";

export type AuthActionState = {
  status: "idle" | "error" | "success";
  message?: string;
  fieldErrors?: Partial<Record<AuthActionField, string[]>>;
};

export const INITIAL_AUTH_ACTION_STATE: AuthActionState = { status: "idle" };
