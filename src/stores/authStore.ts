import { create } from "zustand";
import type { Session } from "@/types";

const KEY = "edu-session";

interface AuthState {
  session: Session | null;
  ready: boolean;
  hydrate: () => void;
  login: (session: Session, remember: boolean) => void;
  logout: () => void;
}

function readSession(): Session | null {
  try {
    const raw = window.localStorage.getItem(KEY) ?? window.sessionStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Session) : null;
  } catch {
    return null;
  }
}

/** Simulated authentication: "remember me" keeps the session in localStorage, otherwise sessionStorage. */
export const useAuthStore = create<AuthState>()((set) => ({
  session: null,
  ready: false,
  hydrate: () => set({ session: readSession(), ready: true }),
  login: (session, remember) => {
    window.localStorage.removeItem(KEY);
    window.sessionStorage.removeItem(KEY);
    (remember ? window.localStorage : window.sessionStorage).setItem(KEY, JSON.stringify(session));
    set({ session });
  },
  logout: () => {
    window.localStorage.removeItem(KEY);
    window.sessionStorage.removeItem(KEY);
    set({ session: null });
  },
}));

