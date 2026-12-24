/**
 * Demo accounts (no backend, no real sign-in). Browsing and saving events never need an account
 * (saved events live in this browser); getting tickets does. That sends people to /auth and brings
 * them back afterwards.
 *
 * Every account keeps its own `lastRole` (localStorage), so two people using the same browser
 * don't share it.
 * There is no welcome screen. Sign up goes straight to where the person was going (Explore, the
 * event, the booking), with a short "Welcome, Ana" (components/welcome-note.tsx).
 * With ?host=1: /organizer/setup -> /organizer/create?first=1.
 */
import { getSavedIds, toggleSaved } from "./event-data";
import { readHostProfile } from "./host";

type Role = "organizer" | null;
type Account = {
  name: string; // "" for Google/Apple demo accounts
  provider?: Provider;
  lastRole: Role;
};

const ACCOUNTS_KEY = "eventloop-demo-accounts"; // { [email]: Account }
const CURRENT_KEY = "eventloop-demo-current"; // email of the signed-in account
const USER_KEY = "eventloop-demo-user"; // display name for the header
const ROLE_KEY = "eventloop-demo-role"; // "organizer" while hosting
const PENDING_SAVE_KEY = "eventloop-pending-save";
const WELCOME_KEY = "eventloop-welcome"; // sessionStorage: the note waits for the next page

const read = (key: string) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
const write = (key: string, value: string | null) => {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {}
};
const readAccounts = (): Record<string, Account> => {
  try {
    const a = JSON.parse(read(ACCOUNTS_KEY) || "{}");
    return a && typeof a === "object" ? a : {};
  } catch {
    return {};
  }
};
const writeAccount = (email: string, account: Account) =>
  write(ACCOUNTS_KEY, JSON.stringify({ ...readAccounts(), [email]: account }));
const normal = (email: string) => email.trim().toLowerCase();

/** Email of the signed-in account ("" when signed out). Used as the owner id of events. */
export const currentUserId = () => {
  const email = read(CURRENT_KEY) || "";
  return email && readAccounts()[email] ? email : "";
};
const currentAccount = () => readAccounts()[currentUserId()] || null;

export const isSignedIn = () => Boolean(currentUserId());
export const userName = () => (isSignedIn() ? read(USER_KEY) || "" : "");
/** Full name of the account for tickets; Google/Apple demo accounts use their display name. */
export const accountName = () =>
  (currentAccount()?.name || "").trim() || userName();
export const isHosting = () => isSignedIn() && read(ROLE_KEY) === "organizer";

/** Only same-site paths are allowed as a return address (browsers read a backslash like "/" and skip tabs). */
export function safeNext(next: string | null | undefined) {
  return next && /^\/(?![/\\])[^\t\r\n]*$/.test(next) ? next : "/";
}

export function authUrl(
  next: string,
  opts: { mode?: "login" | "signup"; host?: boolean } = {},
) {
  const q = new URLSearchParams({ next: safeNext(next) });
  if (opts.mode) q.set("mode", opts.mode);
  if (opts.host) q.set("host", "1");
  return `/auth?${q}`;
}
const here = () => window.location.pathname + window.location.search;

/** Sends a signed-out visitor to /auth (coming back to `next`). Returns true when already signed in.
    replace: Back from /auth would otherwise open this page, which sends them to /auth again. */
export function requireAccount(next = here()) {
  if (isSignedIn()) return true;
  window.location.replace(authUrl(next));
  return false;
}

/** The bookmark: saves or unsaves right away, signed in or not (guests keep saves in this browser). */
export function toggleSave(id: string | number): string[] {
  return toggleSaved(id);
}

/** The welcome for a new account, once: the next page with the guest header shows it. */
function leaveWelcome(name: string) {
  try {
    sessionStorage.setItem(WELCOME_KEY, name ? `Welcome, ${name}` : "Welcome to Eventloop");
  } catch {}
}
export function takeWelcome() {
  try {
    const text = sessionStorage.getItem(WELCOME_KEY) || "";
    sessionStorage.removeItem(WELCOME_KEY);
    return text;
  } catch {
    return "";
  }
}

/** True while a heart tap waits for sign-in (the auth page says why the visitor is there). */
export const hasPendingSave = () => read(PENDING_SAVE_KEY) !== null;

export type Provider = "google" | "apple";
const PROVIDER_NAMES: Record<Provider, string> = {
  google: "Google user",
  apple: "Apple user",
};
export const providerEmail = (p: Provider) => `demo-${p}@eventloop.app`;

export type AuthResult =
  { ok: true; go: string } | { ok: false; error: "exists" | "unknown" };

/**
 * Sign up, log in or "Continue with Google/Apple" (demo). Email sign up refuses an email that
 * already has an account; email log in refuses an unknown one. Google/Apple sign in or up.
 */
export function authenticate({
  mode,
  email,
  name,
  provider,
  host,
  next,
}: {
  mode: "login" | "signup" | "provider";
  email: string;
  name?: string;
  provider?: Provider;
  host: boolean;
  next: string;
}): AuthResult {
  const id = normal(email);
  const existing = readAccounts()[id];
  if (mode === "signup" && existing) return { ok: false, error: "exists" };
  if (mode === "login" && !existing) return { ok: false, error: "unknown" };

  const account: Account = existing || {
    name: provider ? "" : (name || "").trim(),
    provider,
    lastRole: null,
  };
  writeAccount(id, account);
  write(CURRENT_KEY, id);
  const display =
    account.name.split(/\s+/)[0] ||
    (provider ? PROVIDER_NAMES[provider] : id.split("@")[0]);
  write(USER_KEY, display);

  const pending = read(PENDING_SAVE_KEY);
  if (pending) {
    if (!getSavedIds().includes(pending)) toggleSaved(pending);
    write(PENDING_SAVE_KEY, null);
  }

  const target = safeNext(next);
  // "Sign up as a host": the host profile first. With a profile, that page opens their events.
  if (host) {
    write(ROLE_KEY, "organizer");
    return { ok: true, go: "/organizer/setup" };
  }
  // Back to the role this account had when it logged out.
  if (account.lastRole === "organizer" && target === "/" && readHostProfile(id)) {
    write(ROLE_KEY, "organizer");
    return { ok: true, go: "/organizer" };
  }
  // In the middle of a booking the ticket is the welcome.
  if (!existing && !target.startsWith("/checkout")) leaveWelcome(account.name.split(/\s+/)[0]);
  write(ROLE_KEY, null);
  return { ok: true, go: target };
}

/** "Host events" / "Switch to hosting": the same account becomes an organizer. */
export function startHosting() {
  write(ROLE_KEY, "organizer");
}
/** "Switch to exploring": back to the attendee side. */
export function stopHosting() {
  write(ROLE_KEY, null);
}

export function signOut() {
  const id = currentUserId();
  const account = readAccounts()[id];
  // Remember this account's role for its next log in.
  if (account)
    writeAccount(id, {
      ...account,
      lastRole: read(ROLE_KEY) === "organizer" ? "organizer" : null,
    });
  write(CURRENT_KEY, null);
  write(USER_KEY, null);
  write(ROLE_KEY, null);
}
