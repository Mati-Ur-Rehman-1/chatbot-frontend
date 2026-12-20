import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Navigate, Outlet } from "@tanstack/react-router";
import { Hourglass, Loader2 } from "lucide-react";
import { useEffect } from "react";
import type { ReactNode } from "react";
import { AppShell } from "@/components/kb/app-shell";
import { Button } from "@/components/ui/button";
import { ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { settingsQuery } from "@/lib/queries";

// Signed-in area. The session lives in a browser cookie plus local storage,
// so these pages render in the browser only.
export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  head: () => ({ meta: [{ name: "robots", content: "noindex" }] }),
  component: AuthenticatedLayout,
});

function AuthenticatedLayout() {
  const { session, ready } = useAuth();

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center text-muted-foreground">
        <Loader2 className="size-5 animate-spin" />
      </div>
    );
  }
  if (!session) return <Navigate to="/login" />;

  return (
    <AppShell session={session}>
      {session.role === "company_owner" ? (
        <ApprovalGate>
          <Outlet />
        </ApprovalGate>
      ) : (
        <Outlet />
      )}
    </AppShell>
  );
}

/** Company pages answer 403 until a super admin approves the company. */
function ApprovalGate({ children }: { children: ReactNode }) {
  const { setApproved, signOut } = useAuth();
  const settings = useQuery(settingsQuery);
  const pending = settings.error instanceof ApiError && settings.error.status === 403;

  useEffect(() => {
    if (settings.isSuccess) setApproved(true);
    else if (pending) setApproved(false);
  }, [settings.isSuccess, pending, setApproved]);

  if (!pending) return <>{children}</>;

  return (
    <div className="mx-auto max-w-lg rounded-xl border bg-card p-8 text-center shadow-soft">
      <span className="inline-flex size-12 items-center justify-center rounded-full bg-warning-soft text-warning">
        <Hourglass className="size-6" />
      </span>
      <h1 className="mt-5 text-2xl font-semibold">Waiting for approval</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        An administrator needs to approve your company before you can add documents or use the
        chatbot. Check again once you've been told it's approved.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <Button onClick={() => void settings.refetch()} disabled={settings.isFetching}>
          {settings.isFetching ? <Loader2 className="animate-spin" /> : null}
          Check again
        </Button>
        <Button variant="outline" onClick={() => void signOut()}>
          Sign out
        </Button>
      </div>
    </div>
  );
}
