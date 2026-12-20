import { createFileRoute, Link } from "@tanstack/react-router";
import { BookOpen, Code2, MessagesSquare, ShieldCheck } from "lucide-react";
import { Logo } from "@/components/kb/logo";
import { Button } from "@/components/ui/button";
import { homePath, useAuth } from "@/lib/auth";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/")({
  head: () =>
    pageHead(
      "A support chatbot trained on your own documents",
      "Upload documents or add web pages, embed one script on your site, and let visitors get answers from your own knowledge base.",
    ),
  component: Landing,
});

const FEATURES = [
  {
    icon: BookOpen,
    title: "Knowledge base",
    text: "Upload files or add web pages. Each source is processed in the background and you can replace or delete it at any time.",
  },
  {
    icon: Code2,
    title: "One-line widget",
    text: "Copy a single script tag onto your site. Pick the widget colour and limit it to your own domain.",
  },
  {
    icon: MessagesSquare,
    title: "Chat playground",
    text: "Talk to your chatbot before your visitors do and check its answers against your documents.",
  },
  {
    icon: ShieldCheck,
    title: "Your key, your control",
    text: "Each company gets its own API key. Regenerate it in one click if it ever leaks.",
  },
];

const STEPS = [
  "Create your company account and wait for approval.",
  "Add documents and web pages to your knowledge base.",
  "Test the answers in the chat playground.",
  "Paste the widget script on your website.",
];

function Landing() {
  const { session, ready } = useAuth();

  return (
    <div className="min-h-screen">
      <header className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-5">
        <Logo />
        <nav className="flex items-center gap-2">
          {ready && session ? (
            <Button asChild>
              <Link to={homePath(session)}>Open console</Link>
            </Button>
          ) : (
            <>
              <Button asChild variant="ghost">
                <Link to="/login">Sign in</Link>
              </Button>
              <Button asChild>
                <Link to="/register">Create account</Link>
              </Button>
            </>
          )}
        </nav>
      </header>

      <main>
        <section className="mx-auto max-w-6xl px-5 pt-14 pb-20 lg:pt-24">
          <p className="inline-flex rounded-full bg-lime px-3 py-1 text-xs font-semibold text-lime-foreground">
            Knowledge-base chatbot for your website
          </p>
          <h1 className="mt-6 max-w-4xl text-5xl leading-[1.05] font-semibold sm:text-6xl lg:text-7xl">
            A support chatbot that only says what your documents say.
          </h1>
          <p className="mt-6 max-w-2xl text-lg text-muted-foreground">
            Add your documents and web pages, embed one script on your site, and visitors get
            answers drawn from your own knowledge base.
          </p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Button asChild size="lg">
              <Link to="/register">Create your company account</Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link to="/login">Sign in</Link>
            </Button>
          </div>
        </section>

        <section className="border-y bg-card">
          <div className="mx-auto grid max-w-6xl gap-px px-5 py-14 sm:grid-cols-2 lg:grid-cols-4 lg:gap-8">
            {FEATURES.map((feature) => (
              <div key={feature.title} className="py-4">
                <span className="inline-flex size-10 items-center justify-center rounded-lg bg-accent text-accent-foreground">
                  <feature.icon className="size-5" />
                </span>
                <h2 className="mt-4 text-lg font-semibold">{feature.title}</h2>
                <p className="mt-2 text-sm text-muted-foreground">{feature.text}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-5 py-20">
          <h2 className="text-3xl font-semibold">From sign-up to live chat in four steps</h2>
          <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((step, index) => (
              <li key={step} className="rounded-xl border bg-card p-5 shadow-soft">
                <span className="font-display text-3xl font-semibold text-primary">
                  {index + 1}
                </span>
                <p className="mt-3 text-sm">{step}</p>
              </li>
            ))}
          </ol>
        </section>
      </main>

      <footer className="border-t">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-6 text-sm text-muted-foreground">
          <span>KB Chatbot</span>
          <Link to="/login" className="hover:text-foreground">
            Sign in to the console
          </Link>
        </div>
      </footer>
    </div>
  );
}
