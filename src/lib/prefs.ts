import { PREF_MAX_AGE } from "@/i18n/config";

/** Client-only: persist a preference in both a cookie (for SSR) and localStorage. */
export function savePreference(name: string, value: string): void {
  document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=${PREF_MAX_AGE}; samesite=lax`;
  try {
    localStorage.setItem(name, value);
  } catch {
    // Storage can be unavailable (private mode); the cookie is enough.
  }
}

export function readCookie(name: string): string | null {
  const match = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : null;
}

export function readStored(name: string): string | null {
  try {
    return localStorage.getItem(name);
  } catch {
    return null;
  }
}
