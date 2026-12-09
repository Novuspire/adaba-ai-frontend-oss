import { AUTH_COOKIE_NAMES } from "./constants";

export function readSessionRevision() {
  const prefix = `${AUTH_COOKIE_NAMES.sessionRevision}=`;
  return document.cookie.split(";").map((part) => part.trim())
    .find((part) => part.startsWith(prefix))?.slice(prefix.length) ?? null;
}

export function reloadSessionPage() {
  window.location.reload();
}
