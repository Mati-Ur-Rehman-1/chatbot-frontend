import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, CheckCircle2, Circle } from "lucide-react";
import { CompanyOnly } from "@/components/kb/guards";
import { ErrorBlock, LoadingBlock, PageHeader, Panel } from "@/components/kb/page";
import { errorMessage } from "@/lib/api";
import { pageHead } from "@/lib/head";
import { documentsQuery, documentState, settingsQuery } from "@/lib/queries";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => pageHead("Overview", "Your chatbot at a glance.", { noindex: true }),
  component: () => (
    <CompanyOnly>
      <Dashboard />
    </CompanyOnly>
  ),
});

function Dashboard() {
  const settings = useQuery(settingsQuery);
  const documents = useQuery(documentsQuery);

  if (settings.isPending) return <LoadingBlock />;
  if (settings.isError) {
    return (
      <ErrorBlock message={errorMessage(settings.error)} onRetry={() => void settings.refetch()} />
    );
  }

  const list = documents.data?.documents ?? [];
  const ready = list.filter((doc) => documentState(doc.status) === "ready").length;
  const working = list.filter((doc) => documentState(doc.status) === "working").length;
  const domain = settings.data.allowed_domain ?? "";
  const color = settings.data.color ?? "";

  const steps = [
    {
      done: list.length > 0,
      title: "Add your first source",
      text: "Upload a document or add a web page for the chatbot to learn from.",
      to: "/knowledge-base" as const,
    },
    {
      done: domain.length > 0,
      title: "Set your website domain",
      text: "Limit the widget to your own site so nobody else can use your key.",
      to: "/settings" as const,
    },
    {
      done: ready > 0,
      title: "Test the answers",
      text: "Ask a few real customer questions in the playground.",
      to: "/playground" as const,
    },
    {
      done: false,
      title: "Install the widget",
      text: "Paste one script tag on your website.",
      to: "/widget" as const,
    },
  ];

  return (
    <>
      <PageHeader
        title={`Welcome, ${settings.data.company_name}`}
        description="A quick look at your chatbot and what to do next."
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <Panel>
          <p className="text-sm text-muted-foreground">Sources</p>
          <p className="mt-2 font-display text-4xl font-semibold">
            {documents.isPending ? "…" : list.length}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {ready} ready{working > 0 ? `, ${working} processing` : ""}
          </p>
        </Panel>
        <Panel>
          <p className="text-sm text-muted-foreground">Allowed domain</p>
          <p className="mt-2 truncate font-display text-2xl font-semibold" title={domain}>
            {domain.length > 0 ? domain : "Not set"}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {domain.length > 0 ? "The widget only works on this site." : "Any site can use it."}
          </p>
        </Panel>
        <Panel>
          <p className="text-sm text-muted-foreground">Widget colour</p>
          <div className="mt-2 flex items-center gap-3">
            <span
              className="size-9 shrink-0 rounded-lg border"
              style={{ backgroundColor: color.length > 0 ? color : "transparent" }}
            />
            <span className="font-mono text-lg">{color.length > 0 ? color : "Default"}</span>
          </div>
          <p className="mt-2 text-sm text-muted-foreground">Change it in Settings.</p>
        </Panel>
      </div>

      <Panel title="Getting started" className="mt-6">
        <ul className="divide-y">
          {steps.map((step) => (
            <li key={step.title}>
              <Link
                to={step.to}
                className="group flex items-center gap-4 py-4 first:pt-0 last:pb-0"
              >
                {step.done ? (
                  <CheckCircle2 className="size-5 shrink-0 text-success" />
                ) : (
                  <Circle className="size-5 shrink-0 text-muted-foreground" />
                )}
                <span className="min-w-0 flex-1">
                  <span className="block font-medium">{step.title}</span>
                  <span className="block text-sm text-muted-foreground">{step.text}</span>
                </span>
                <ArrowRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-1" />
              </Link>
            </li>
          ))}
        </ul>
      </Panel>
    </>
  );
}
