import { useMutation, useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { CheckCircle2, Loader2 } from "lucide-react";
import { useState } from "react";
import { z } from "zod";
import { AuthShell, FormError } from "@/components/kb/auth-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api, errorMessage } from "@/lib/api";
import { pageHead } from "@/lib/head";
import { shouldRetry } from "@/lib/queries";
import { MIN_PASSWORD_LENGTH, validateNewPassword } from "@/lib/validation";

export const Route = createFileRoute("/reset-password")({
  validateSearch: z.object({ token: z.string().optional() }),
  head: () =>
    pageHead("Reset password", "Choose a new password for your KB Chatbot account.", {
      noindex: true,
    }),
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const { token } = Route.useSearch();
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  const check = useQuery({
    queryKey: ["reset-token", token ?? ""],
    queryFn: () => api.checkResetToken(token ?? ""),
    enabled: Boolean(token),
    retry: shouldRetry,
    staleTime: Infinity,
  });

  const reset = useMutation({
    mutationFn: () => api.resetPassword({ token: token ?? "", new_password: password }),
  });

  if (reset.isSuccess) {
    return (
      <AuthShell title="Password updated" subtitle="You can now sign in with your new password.">
        <div className="flex items-start gap-3 rounded-xl border bg-card p-5 shadow-soft">
          <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-success" />
          <p className="text-sm">Your password has been changed.</p>
        </div>
        <Button asChild className="mt-6 w-full">
          <Link to="/login">Go to sign in</Link>
        </Button>
      </AuthShell>
    );
  }

  if (!token || check.data === false) {
    return (
      <AuthShell
        title="This link doesn't work"
        subtitle="The reset link is missing, has expired or was already used."
      >
        <Button asChild className="w-full">
          <Link to="/forgot-password">Request a new link</Link>
        </Button>
      </AuthShell>
    );
  }

  if (check.isPending) {
    return (
      <AuthShell title="Reset password" subtitle="Checking your reset link.">
        <Loader2 className="size-5 animate-spin text-muted-foreground" />
      </AuthShell>
    );
  }

  if (check.isError) {
    return (
      <AuthShell title="Reset password" subtitle="We couldn't check your reset link.">
        <FormError message={errorMessage(check.error)} />
        <Button className="mt-5 w-full" variant="outline" onClick={() => void check.refetch()}>
          Try again
        </Button>
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Choose a new password" subtitle="Enter a new password for your account.">
      <form
        className="space-y-5"
        onSubmit={(event) => {
          event.preventDefault();
          const problem = validateNewPassword(password, confirmation);
          setFormError(problem);
          if (!problem) reset.mutate();
        }}
      >
        <div className="space-y-2">
          <Label htmlFor="password">New password</Label>
          <Input
            id="password"
            type="password"
            autoComplete="new-password"
            required
            minLength={MIN_PASSWORD_LENGTH}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="confirmation">Confirm new password</Label>
          <Input
            id="confirmation"
            type="password"
            autoComplete="new-password"
            required
            value={confirmation}
            onChange={(event) => setConfirmation(event.target.value)}
          />
        </div>
        <FormError message={formError ?? (reset.isError ? errorMessage(reset.error) : null)} />
        <Button type="submit" className="w-full" disabled={reset.isPending}>
          {reset.isPending ? <Loader2 className="animate-spin" /> : null}
          Update password
        </Button>
      </form>
    </AuthShell>
  );
}
