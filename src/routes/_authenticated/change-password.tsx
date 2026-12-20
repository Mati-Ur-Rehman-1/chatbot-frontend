import { useMutation } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { FormError } from "@/components/kb/auth-shell";
import { CompanyOnly } from "@/components/kb/guards";
import { PageHeader, Panel } from "@/components/kb/page";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api, errorMessage } from "@/lib/api";
import { pageHead } from "@/lib/head";
import { MIN_PASSWORD_LENGTH, validateNewPassword } from "@/lib/validation";

export const Route = createFileRoute("/_authenticated/change-password")({
  head: () => pageHead("Change password", "Update your account password.", { noindex: true }),
  component: () => (
    <CompanyOnly>
      <ChangePasswordPage />
    </CompanyOnly>
  ),
});

function ChangePasswordPage() {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [problem, setProblem] = useState<string | null>(null);

  const change = useMutation({
    mutationFn: () => api.changePassword({ current_password: current, new_password: next }),
    onSuccess: () => {
      toast.success("Password changed.");
      setCurrent("");
      setNext("");
      setConfirmation("");
    },
  });

  return (
    <>
      <PageHeader title="Change password" description="Choose a new password for your account." />
      <Panel className="max-w-md">
        <form
          className="space-y-5"
          onSubmit={(event) => {
            event.preventDefault();
            const error =
              next === current
                ? "Choose a password that's different from your current one."
                : validateNewPassword(next, confirmation);
            setProblem(error);
            if (!error) change.mutate();
          }}
        >
          <div className="space-y-2">
            <Label htmlFor="current-password">Current password</Label>
            <Input
              id="current-password"
              type="password"
              autoComplete="current-password"
              required
              value={current}
              onChange={(event) => setCurrent(event.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="new-password">New password</Label>
            <Input
              id="new-password"
              type="password"
              autoComplete="new-password"
              required
              minLength={MIN_PASSWORD_LENGTH}
              value={next}
              onChange={(event) => setNext(event.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="confirm-password">Confirm new password</Label>
            <Input
              id="confirm-password"
              type="password"
              autoComplete="new-password"
              required
              value={confirmation}
              onChange={(event) => setConfirmation(event.target.value)}
            />
          </div>
          <FormError message={problem ?? (change.isError ? errorMessage(change.error) : null)} />
          <Button type="submit" disabled={change.isPending}>
            {change.isPending ? <Loader2 className="animate-spin" /> : null}
            Change password
          </Button>
        </form>
      </Panel>
    </>
  );
}
