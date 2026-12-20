import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ExternalLink } from "lucide-react";
import { CompanyOnly } from "@/components/kb/guards";
import { CopyButton, ErrorBlock, LoadingBlock, PageHeader, Panel } from "@/components/kb/page";
import { Button } from "@/components/ui/button";
import { errorMessage } from "@/lib/api";
import { API_BASE_URL } from "@/lib/config";
import { pageHead } from "@/lib/head";
import { settingsQuery } from "@/lib/queries";

export const Route = createFileRoute("/_authenticated/widget")({
  head: () =>
    pageHead("Install widget", "Add the chat widget to your website with one script tag.", {
      noindex: true,
    }),
  component: () => (
    <CompanyOnly>
      <WidgetPage />
    </CompanyOnly>
  ),
});

function WidgetPage() {
  const settings = useQuery(settingsQuery);

  if (settings.isPending) return <LoadingBlock />;
  if (settings.isError) {
    return (
      <ErrorBlock message={errorMessage(settings.error)} onRetry={() => void settings.refetch()} />
    );
  }

  const apiKey = settings.data.api_key ?? "";
  const domain = settings.data.allowed_domain ?? "";
  const snippet = `<script src="${API_BASE_URL}/widget/${apiKey}.js"></script>`;

  return (
    <>
      <PageHeader
        title="Install widget"
        description="Paste one line into your website and the chat bubble appears on every page that includes it."
      />

      {apiKey.length === 0 ? (
        <Panel>
          <p className="text-sm">
            You need an API key before you can install the widget.{" "}
            <Link to="/settings" className="font-medium text-primary hover:underline">
              Generate one in Settings
            </Link>
            .
          </p>
        </Panel>
      ) : (
        <div className="space-y-6">
          <Panel
            title="1. Copy your script"
            description="This script contains your API key. Regenerating the key in Settings changes it."
          >
            <pre className="overflow-x-auto rounded-lg bg-sidebar p-4 font-mono text-sm text-sidebar-accent-foreground">
              <code>{snippet}</code>
            </pre>
            <div className="mt-4 flex flex-wrap gap-2">
              <CopyButton value={snippet} label="Copy script" />
              <Button asChild variant="ghost" size="sm">
                <a
                  href={`${API_BASE_URL}/widget-demo/${apiKey}/`}
                  target="_blank"
                  rel="noreferrer"
                >
                  <ExternalLink />
                  Open demo page
                </a>
              </Button>
            </div>
            <p className="mt-3 text-xs text-muted-foreground">
              The demo page is only available while the server runs in debug mode.
            </p>
          </Panel>

          <Panel title="2. Paste it into your website">
            <p className="text-sm text-muted-foreground">
              Put the script just before the closing <code className="font-mono">&lt;/body&gt;</code>{" "}
              tag of your site's template, so it loads on every page where you want the chat.
            </p>
          </Panel>

          <Panel title="3. Check your allowed domain">
            {domain.length > 0 ? (
              <p className="text-sm text-muted-foreground">
                The widget answers only on{" "}
                <span className="font-medium text-foreground">{domain}</span>. On any other site
                the chat is refused.
              </p>
            ) : (
              <p className="text-sm text-muted-foreground">
                No allowed domain is set, so any website with your script can use your chatbot.
              </p>
            )}
            <Button asChild variant="outline" size="sm" className="mt-4">
              <Link to="/settings">{domain.length > 0 ? "Change domain" : "Set a domain"}</Link>
            </Button>
          </Panel>
        </div>
      )}
    </>
  );
}
