import { useMutation } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { CheckCircle2, Loader2 } from "lucide-react";
import { useState } from "react";
import { AuthShell, FormError } from "@/components/kb/auth-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api, errorMessage } from "@/lib/api";
import { pageHead } from "@/lib/head";
import { MIN_PASSWORD_LENGTH, validateNewPassword } from "@/lib/validation";

export const Route = createFileRoute("/register")({
  head: () =>
    pageHead(
      "Create a company account",
      "Register your company to build a chatbot from your own knowledge base.",
    ),
  component: RegisterPage,
});

function RegisterPage() {
  const [companyName, setCompanyName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  const register = useMutation({
    mutationFn: () =>
      api.register({ company_name: companyName.trim(), email: email.trim(), password }),
  });

  if (register.isSuccess) {
    const approved = register.data.is_approved === true;
    return (
      <AuthShell
        title="Account created"
        subtitle={
          approved
            ? "Your company is ready. Sign in to set up your chatbot."
            : "Your company is waiting for approval by an administrator."
        }
      >
        <div className="flex items-start gap-3 rounded-xl border bg-card p-5 shadow-soft">
          <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-success" />
          <p className="text-sm">
            {approved
              ? "You can sign in right away."
              : "You can sign in now, and the console unlocks as soon as your company is approved."}
          </p>
        </div>
        <Button asChild className="mt-6 w-full">
          <Link to="/login">Go to sign in</Link>
        </Button>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="Create a company account"
      subtitle="An administrator approves new companies before the console unlocks."
      footer={
        <>
          Already registered?{" "}
          <Link to="/login" className="font-medium text-primary hover:underline">
            Sign in
          </Link>
        </>
      }
    >
      <form
        className="space-y-5"
        onSubmit={(event) => {
          event.preventDefault();
          const problem = validateNewPassword(password, confirmation);
          setFormError(problem);
          if (!problem) register.mutate();
        }}
      >
        <div className="space-y-2">
          <Label htmlFor="company">Company name</Label>
          <Input
            id="company"
            autoComplete="organization"
            required
            maxLength={200}
            value={companyName}
            onChange={(event) => setCompanyName(event.target.value)}
          />
        </div>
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
        <div className="space-y-2">
          <Label htmlFor="password">Password</Label>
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
          <Label htmlFor="confirmation">Confirm password</Label>
          <Input
            id="confirmation"
            type="password"
            autoComplete="new-password"
            required
            value={confirmation}
            onChange={(event) => setConfirmation(event.target.value)}
          />
        </div>
        <FormError
          message={formError ?? (register.isError ? errorMessage(register.error) : null)}
        />
        <Button type="submit" className="w-full" disabled={register.isPending}>
          {register.isPending ? <Loader2 className="animate-spin" /> : null}
          Create account
        </Button>
      </form>
    </AuthShell>
  );
}
