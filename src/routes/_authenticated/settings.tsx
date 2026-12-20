import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Eye, EyeOff, Loader2, RotateCcw } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { FormError } from "@/components/kb/auth-shell";
import { CompanyOnly } from "@/components/kb/guards";
import { CopyButton, ErrorBlock, LoadingBlock, PageHeader, Panel } from "@/components/kb/page";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api, errorMessage } from "@/lib/api";
import type { CompanySettings } from "@/lib/api";
import { pageHead } from "@/lib/head";
import { settingsQuery } from "@/lib/queries";
import { normalizeDomain, validateColor, validateDomain } from "@/lib/validation";

export const Route = createFileRoute("/_authenticated/settings")({
  head: () =>
    pageHead("Settings", "Company details, allowed domain, widget colour and API key.", {
      noindex: true,
    }),
  component: () => (
    <CompanyOnly>
      <SettingsPage />
    </CompanyOnly>
  ),
});

const DEFAULT_COLOR = "#4f46e5";

function SettingsPage() {
  const settings = useQuery(settingsQuery);

  return (
    <>
      <PageHeader
        title="Settings"
        description="Where your widget may run, how it looks, and the key it uses."
      />
      {settings.isPending ? (
        <LoadingBlock />
      ) : settings.isError ? (
        <ErrorBlock
          message={errorMessage(settings.error)}
          onRetry={() => void settings.refetch()}
        />
      ) : (
        <div className="space-y-6">
          <Panel title="Company">
            <dl className="grid gap-5 sm:grid-cols-2">
              <div>
                <dt className="text-sm text-muted-foreground">Company name</dt>
                <dd className="mt-1 font-medium">{settings.data.company_name}</dd>
              </div>
              <div>
                <dt className="text-sm text-muted-foreground">Account email</dt>
                <dd className="mt-1 font-medium break-all">{settings.data.email}</dd>
              </div>
            </dl>
            <Button asChild variant="outline" size="sm" className="mt-5">
              <Link to="/change-password">Change password</Link>
            </Button>
          </Panel>
          <DomainForm settings={settings.data} />
          <ColorForm settings={settings.data} />
          <ApiKeyPanel apiKey={settings.data.api_key ?? ""} />
        </div>
      )}
    </>
  );
}

function useSettingsUpdate(successText: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: api.updateSettings,
    onSuccess: () => toast.success(successText),
    onSettled: () => queryClient.invalidateQueries({ queryKey: settingsQuery.queryKey }),
  });
}

function DomainForm({ settings }: { settings: CompanySettings }) {
  const [domain, setDomain] = useState(settings.allowed_domain ?? "");
  const [problem, setProblem] = useState<string | null>(null);
  const update = useSettingsUpdate("Allowed domain saved.");

  return (
    <Panel
      title="Allowed domain"
      description="The chat widget only answers on this website. Enter the domain without https:// or a path."
    >
      <form
        className="flex flex-wrap items-start gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          const value = normalizeDomain(domain);
          setDomain(value);
          const error = validateDomain(value);
          setProblem(error);
          if (!error) update.mutate({ allowed_domain: value });
        }}
      >
        <div className="min-w-0 flex-1 basis-64 space-y-2">
          <Label htmlFor="allowed-domain">Website domain</Label>
          <Input
            id="allowed-domain"
            placeholder="example.com"
            value={domain}
            onChange={(event) => setDomain(event.target.value)}
          />
          <FormError message={problem ?? (update.isError ? errorMessage(update.error) : null)} />
        </div>
        <Button type="submit" className="mt-7" disabled={update.isPending}>
          {update.isPending ? <Loader2 className="animate-spin" /> : null}
          Save domain
        </Button>
      </form>
    </Panel>
  );
}

function ColorForm({ settings }: { settings: CompanySettings }) {
  const [color, setColor] = useState(settings.color ?? DEFAULT_COLOR);
  const [problem, setProblem] = useState<string | null>(null);
  const update = useSettingsUpdate("Widget colour saved.");
  const pickerValue = validateColor(color) === null ? color : DEFAULT_COLOR;

  return (
    <Panel title="Widget colour" description="The main colour of the chat bubble and its header.">
      <form
        className="flex flex-wrap items-start gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          const value = color.trim().toLowerCase();
          setColor(value);
          const error = validateColor(value);
          setProblem(error);
          if (!error) update.mutate({ color: value });
        }}
      >
        <div className="space-y-2">
          <Label htmlFor="widget-color">Colour</Label>
          <div className="flex items-center gap-2">
            <input
              type="color"
              aria-label="Pick a colour"
              className="h-9 w-12 cursor-pointer rounded-md border border-input bg-card p-1"
              value={pickerValue}
              onChange={(event) => setColor(event.target.value.toLowerCase())}
            />
            <Input
              id="widget-color"
              className="w-32 font-mono"
              placeholder={DEFAULT_COLOR}
              value={color}
              onChange={(event) => setColor(event.target.value)}
            />
          </div>
          <FormError message={problem ?? (update.isError ? errorMessage(update.error) : null)} />
        </div>
        <Button type="submit" className="mt-7" disabled={update.isPending}>
          {update.isPending ? <Loader2 className="animate-spin" /> : null}
          Save colour
        </Button>
      </form>
    </Panel>
  );
}

function ApiKeyPanel({ apiKey }: { apiKey: string }) {
  const queryClient = useQueryClient();
  const [visible, setVisible] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const revoke = useMutation({
    mutationFn: api.revokeApiKey,
    onSuccess: () => {
      toast.success("New API key created. Update the script on your website.");
      setVisible(true);
    },
    onError: (error) => toast.error(errorMessage(error)),
    onSettled: () => {
      setConfirmOpen(false);
      return queryClient.invalidateQueries({ queryKey: settingsQuery.queryKey });
    },
  });

  const hasKey = apiKey.length > 0;
  const shown = visible ? apiKey : "•".repeat(Math.min(Math.max(apiKey.length, 8), 40));

  return (
    <Panel
      title="API key"
      description="Identifies your company to the chat widget. It appears in the script on your website, so limit its use with the allowed domain above."
    >
      {hasKey ? (
        <div className="flex flex-wrap items-center gap-2">
          <code className="min-w-0 flex-1 basis-64 truncate rounded-md border bg-muted px-3 py-2 font-mono text-sm">
            {shown}
          </code>
          <Button variant="outline" size="sm" onClick={() => setVisible((current) => !current)}>
            {visible ? <EyeOff /> : <Eye />}
            {visible ? "Hide" : "Show"}
          </Button>
          <CopyButton value={apiKey} />
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">You don't have an API key yet.</p>
      )}

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogTrigger asChild>
          <Button variant="outline" size="sm" className="mt-5">
            <RotateCcw />
            {hasKey ? "Regenerate key" : "Generate key"}
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Regenerate your API key?</AlertDialogTitle>
            <AlertDialogDescription>
              The current key stops working immediately. Your widget will be offline until you
              replace the script on your website with the new one.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={revoke.isPending}
              onClick={(event) => {
                event.preventDefault();
                revoke.mutate();
              }}
            >
              {revoke.isPending ? <Loader2 className="animate-spin" /> : null}
              Regenerate
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Panel>
  );
}
