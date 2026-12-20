import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Loader2, RotateCcw, Send } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { CompanyOnly } from "@/components/kb/guards";
import { ErrorBlock, LoadingBlock, PageHeader, Panel } from "@/components/kb/page";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { api, ApiError, errorMessage } from "@/lib/api";
import type { ChatMessage } from "@/lib/api";
import { MAX_CHAT_MESSAGE_LENGTH } from "@/lib/config";
import { pageHead } from "@/lib/head";
import { settingsQuery, shouldRetry } from "@/lib/queries";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/playground")({
  head: () =>
    pageHead("Chat playground", "Talk to your chatbot and check its answers.", { noindex: true }),
  component: () => (
    <CompanyOnly>
      <PlaygroundPage />
    </CompanyOnly>
  ),
});

const CONVERSATION_KEY = "kb.playground.conversation";

type Conversation = { conversationId: string | null; messages: ChatMessage[] };

function readConversationId(): string | null {
  try {
    return window.sessionStorage.getItem(CONVERSATION_KEY);
  } catch {
    return null;
  }
}

function writeConversationId(id: string | null): void {
  try {
    if (id) window.sessionStorage.setItem(CONVERSATION_KEY, id);
    else window.sessionStorage.removeItem(CONVERSATION_KEY);
  } catch {
    // Without storage the conversation simply doesn't survive a reload.
  }
}

function PlaygroundPage() {
  const settings = useQuery(settingsQuery);

  return (
    <>
      <PageHeader
        title="Chat playground"
        description="Ask the questions your visitors would ask. Answers come from the ready sources in your knowledge base."
      />
      {settings.isPending ? (
        <LoadingBlock />
      ) : settings.isError ? (
        <ErrorBlock
          message={errorMessage(settings.error)}
          onRetry={() => void settings.refetch()}
        />
      ) : (settings.data.api_key ?? "").length === 0 ? (
        <Panel>
          <p className="text-sm">
            You need an API key to chat.{" "}
            <Link to="/settings" className="font-medium text-primary hover:underline">
              Generate one in Settings
            </Link>
            .
          </p>
        </Panel>
      ) : (
        <Chat apiKey={settings.data.api_key ?? ""} />
      )}
    </>
  );
}

function chatErrorText(error: unknown): string {
  if (error instanceof ApiError && error.status === 403) {
    return "The server refused this message. If you've set an allowed domain, chat only works from that website, so test with the widget there.";
  }
  return errorMessage(error);
}

function Chat({ apiKey }: { apiKey: string }) {
  const queryClient = useQueryClient();
  const queryKey = ["playground", apiKey];
  const [draft, setDraft] = useState("");
  const endRef = useRef<HTMLDivElement>(null);

  // The conversation lives in the query cache: loaded once from the server's
  // history, then updated as messages are sent.
  const conversation = useQuery({
    queryKey,
    queryFn: async (): Promise<Conversation> => {
      const stored = readConversationId();
      if (!stored) return { conversationId: null, messages: [] };
      const history = await api.conversationHistory(apiKey, stored);
      return { conversationId: history.conversation_id ?? null, messages: history.messages };
    },
    staleTime: Infinity,
    gcTime: Infinity,
    retry: shouldRetry,
  });

  const append = (message: ChatMessage, conversationId?: string) => {
    queryClient.setQueryData<Conversation>(queryKey, (current) => ({
      conversationId: conversationId ?? current?.conversationId ?? null,
      messages: [...(current?.messages ?? []), message],
    }));
  };

  const send = useMutation({
    mutationFn: (message: string) =>
      api.sendChat({
        api_key: apiKey,
        message,
        conversation_id: queryClient.getQueryData<Conversation>(queryKey)?.conversationId ?? null,
      }),
    onMutate: (message) => {
      append({ sender: "user", text: message });
      setDraft("");
    },
    onSuccess: (reply) => {
      writeConversationId(reply.conversation_id);
      append({ sender: "bot", text: reply.reply }, reply.conversation_id);
    },
  });

  const messages = conversation.data?.messages ?? [];
  const count = messages.length;

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "nearest" });
  }, [count, send.isPending]);

  const text = draft.trim();
  const canSend = text.length > 0 && text.length <= MAX_CHAT_MESSAGE_LENGTH && !send.isPending;
  const submit = () => {
    if (canSend) send.mutate(text);
  };

  const startOver = () => {
    writeConversationId(null);
    send.reset();
    queryClient.setQueryData<Conversation>(queryKey, { conversationId: null, messages: [] });
  };

  return (
    <Panel className="flex h-[min(70vh,44rem)] flex-col p-0">
      <div className="flex items-center justify-between gap-3 border-b px-5 py-3">
        <p className="text-sm font-medium">Conversation</p>
        <Button variant="ghost" size="sm" onClick={startOver} disabled={count === 0}>
          <RotateCcw />
          New conversation
        </Button>
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto px-5 py-5" aria-live="polite">
        {conversation.isPending ? (
          <LoadingBlock label="Loading conversation" />
        ) : count === 0 ? (
          <p className="py-12 text-center text-sm text-muted-foreground">
            Send a message to start. Try a question your documents can answer.
          </p>
        ) : (
          messages.map((message, index) => (
            <div
              key={`${index}-${message.sender}`}
              className={cn("flex", message.sender === "user" ? "justify-end" : "justify-start")}
            >
              <p
                className={cn(
                  "max-w-[80%] rounded-2xl px-4 py-2.5 text-sm whitespace-pre-wrap",
                  message.sender === "user"
                    ? "rounded-br-sm bg-primary text-primary-foreground"
                    : "rounded-bl-sm bg-muted",
                )}
              >
                {message.text}
              </p>
            </div>
          ))
        )}
        {send.isPending ? (
          <div className="flex justify-start">
            <p className="inline-flex items-center gap-2 rounded-2xl rounded-bl-sm bg-muted px-4 py-2.5 text-sm text-muted-foreground">
              <Loader2 className="size-3.5 animate-spin" />
              Thinking
            </p>
          </div>
        ) : null}
        {send.isError ? (
          <p role="alert" className="rounded-lg bg-destructive/10 px-4 py-2.5 text-sm text-destructive">
            {chatErrorText(send.error)}
          </p>
        ) : null}
        <div ref={endRef} />
      </div>

      <form
        className="border-t p-4"
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <div className="flex items-end gap-2">
          <Textarea
            aria-label="Your message"
            placeholder="Type a message"
            rows={2}
            className="min-h-0 resize-none"
            value={draft}
            maxLength={MAX_CHAT_MESSAGE_LENGTH}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                submit();
              }
            }}
          />
          <Button type="submit" disabled={!canSend}>
            <Send />
            Send
          </Button>
        </div>
        <p className="mt-2 text-right text-xs text-muted-foreground">
          {draft.length}/{MAX_CHAT_MESSAGE_LENGTH}
        </p>
      </form>
    </Panel>
  );
}
