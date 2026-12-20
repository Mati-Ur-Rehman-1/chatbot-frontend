import { useMutation } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Loader2, MailCheck } from "lucide-react";
import { useState } from "react";
import { AuthShell, FormError } from "@/components/kb/auth-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api, errorMessage } from "@/lib/api";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/forgot-password")({
  head: () => pageHead("Forgot password", "Request a link to reset your KB Chatbot password."),
  component: ForgotPasswordPage,
});

function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const request = useMutation({ mutationFn: () => api.forgotPassword(email.trim()) });

  const backToSignIn = (
    <Link to="/login" className="font-medium text-primary hover:underline">
      Back to sign in
    </Link>
  );

  if (request.isSuccess) {
    return (
      <AuthShell
        title="Check your email"
        subtitle="If an account exists for that address, a reset link is on its way."
        footer={backToSignIn}
      >
        <div className="flex items-start gap-3 rounded-xl border bg-card p-5 shadow-soft">
          <MailCheck className="mt-0.5 size-5 shrink-0 text-success" />
          <p className="text-sm">
            Open the link in the email to choose a new password. It can take a minute to arrive.
          </p>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="Forgot your password?"
      subtitle="Enter your account email and we'll send you a reset link."
      footer={backToSignIn}
    >
      <form
        className="space-y-5"
        onSubmit={(event) => {
          event.preventDefault();
          request.mutate();
        }}
      >
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </div>
        <FormError message={request.isError ? errorMessage(request.error) : null} />
        <Button type="submit" className="w-full" disabled={request.isPending}>
          {request.isPending ? <Loader2 className="animate-spin" /> : null}
          Send reset link
        </Button>
      </form>
    </AuthShell>
  );
}
