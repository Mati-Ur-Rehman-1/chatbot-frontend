import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { api, setUnauthorizedHandler } from "./api";

// The backend has no "who am I" endpoint, so the role returned at sign-in is
// remembered here. It is only a hint for the UI: the session cookie decides
// what the server allows, and a 401 clears this hint.
const STORAGE_KEY = "kb.session";

const sessionSchema = z.discriminatedUnion("role", [
  z.object({
    role: z.literal("company_owner"),
    email: z.string(),
    companyId: z.number(),
    isApproved: z.boolean(),
  }),
  z.object({ role: z.literal("super_admin"), email: z.string(), adminId: z.number() }),
]);
export type Session = z.infer<typeof sessionSchema>;

export function homePath(session: Session): "/admin" | "/dashboard" {
  return session.role === "super_admin" ? "/admin" : "/dashboard";
}

function readStoredSession(): Session | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = sessionSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

function storeSession(session: Session | null): void {
  try {
    if (session) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
    else window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Storage can be unavailable (private mode); the session then lasts until reload.
  }
}

type AuthContextValue = {
  session: Session | null;
  /** False until the stored session has been read in the browser. */
  ready: boolean;
  signIn: (email: string, password: string) => Promise<Session>;
  signOut: () => Promise<void>;
  setApproved: (isApproved: boolean) => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  useEffect(() => {
    setSession(readStoredSession());
    setReady(true);
  }, []);

  const clear = useCallback(() => {
    storeSession(null);
    setSession(null);
    queryClient.clear();
  }, [queryClient]);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      clear();
      toast.error("Your session has ended. Please sign in again.", { id: "session-ended" });
      void navigate({ to: "/login" });
    });
    return () => setUnauthorizedHandler(null);
  }, [clear, navigate]);

  const signIn = useCallback(
    async (email: string, password: string): Promise<Session> => {
      const result = await api.login({ email, password });
      const next: Session =
        result.role === "super_admin"
          ? { role: "super_admin", email, adminId: result.admin_id }
          : {
              role: "company_owner",
              email,
              companyId: result.company_id,
              isApproved: result.is_approved,
            };
      queryClient.clear();
      storeSession(next);
      setSession(next);
      return next;
    },
    [queryClient],
  );

  const signOut = useCallback(async () => {
    try {
      await api.logout();
    } catch {
      // Already signed out on the server; clear locally either way.
    }
    clear();
    await navigate({ to: "/login" });
  }, [clear, navigate]);

  const setApproved = useCallback((isApproved: boolean) => {
    setSession((current) => {
      if (!current || current.role !== "company_owner" || current.isApproved === isApproved) {
        return current;
      }
      const next: Session = { ...current, isApproved };
      storeSession(next);
      return next;
    });
  }, []);

  const value = useMemo(
    () => ({ session, ready, signIn, signOut, setApproved }),
    [session, ready, signIn, signOut, setApproved],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside AuthProvider");
  return value;
}
