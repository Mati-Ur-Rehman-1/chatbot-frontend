import { z } from "zod";
import { API_PROXY_PREFIX } from "./config";

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

const ERROR_TEXT: Record<string, string> = {
  invalid_credentials: "Wrong email or password.",
  unauthorized: "Your session has ended. Please sign in again.",
  pending_approval: "Your company is waiting for approval.",
  email_exists: "An account with this email already exists.",
  upstream_unreachable: "The chatbot server can't be reached right now. Try again shortly.",
};

const STATUS_TEXT: Record<number, string> = {
  400: "The server rejected this request. Check the fields and try again.",
  401: "Your session has ended. Please sign in again.",
  403: "You don't have access to this yet.",
  404: "That item no longer exists.",
  409: "An account with this email already exists.",
};

export function describeError(code: string, status: number): string {
  const known = ERROR_TEXT[code];
  if (known) return known;
  if (code.includes(" ")) return code;
  if (code.length > 0) {
    const text = code.replaceAll("_", " ");
    return `${text.charAt(0).toUpperCase()}${text.slice(1)}.`;
  }
  return STATUS_TEXT[status] ?? "Something went wrong. Please try again.";
}

export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  return "Something went wrong. Please try again.";
}

let unauthorizedHandler: (() => void) | null = null;

/** Called when a signed-in request comes back 401 (the session cookie expired). */
export function setUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler;
}

function csrfToken(): string | null {
  const match = /(?:^|;\s*)csrftoken=([^;]+)/.exec(document.cookie);
  return match?.[1] ?? null;
}

type RequestOptions = {
  method?: "GET" | "POST" | "PATCH" | "DELETE";
  json?: unknown;
  form?: FormData;
  query?: Record<string, string>;
  /** True for endpoints that rely on the session cookie. */
  session?: boolean;
};

const errorSchema = z.object({ error: z.string() });

async function request<T>(
  path: string,
  schema: z.ZodType<T>,
  options: RequestOptions = {},
): Promise<T> {
  const url = new URL(`${API_PROXY_PREFIX}${path}`, window.location.origin);
  for (const [key, value] of Object.entries(options.query ?? {})) {
    url.searchParams.set(key, value);
  }

  const method = options.method ?? "GET";
  const headers = new Headers({ Accept: "application/json" });
  const init: RequestInit = { method, headers, credentials: "include" };
  if (options.json !== undefined) {
    headers.set("Content-Type", "application/json");
    init.body = JSON.stringify(options.json);
  } else if (options.form) {
    // The browser sets the multipart boundary itself.
    init.body = options.form;
  }
  if (method !== "GET") {
    const token = csrfToken();
    if (token) headers.set("X-CSRFToken", token);
  }

  let response: Response;
  try {
    response = await fetch(url, init);
  } catch {
    throw new ApiError(0, "network", "Couldn't reach the server. Check your connection.");
  }

  const text = await response.text();
  let body: unknown = null;
  if (text.length > 0) {
    try {
      body = JSON.parse(text);
    } catch {
      body = null;
    }
  }

  if (!response.ok) {
    const parsed = errorSchema.safeParse(body);
    const code = parsed.success ? parsed.data.error : "";
    if (response.status === 401 && options.session) unauthorizedHandler?.();
    throw new ApiError(response.status, code, describeError(code, response.status));
  }

  const result = schema.safeParse(body);
  if (!result.success) {
    throw new ApiError(response.status, "bad_response", "The server sent an unexpected reply.");
  }
  return result.data;
}

// ---------- Schemas ----------

const messageSchema = z.object({ message: z.string().optional() });

const loginSchema = z.discriminatedUnion("role", [
  z.object({ role: z.literal("super_admin"), admin_id: z.number() }),
  z.object({
    role: z.literal("company_owner"),
    company_id: z.number(),
    is_approved: z.boolean(),
    api_key: z.string().nullish(),
  }),
]);
export type LoginResult = z.infer<typeof loginSchema>;

const registerSchema = z.object({
  message: z.string().optional(),
  company_id: z.number().optional(),
  is_approved: z.boolean().optional(),
});

const settingsSchema = z.object({
  company_name: z.string(),
  email: z.string(),
  allowed_domain: z.string().nullish(),
  api_key: z.string().nullish(),
  color: z.string().nullish(),
});
export type CompanySettings = z.infer<typeof settingsSchema>;

const settingsUpdateSchema = z.object({
  message: z.string().optional(),
  allowed_domain: z.string().nullish(),
  color: z.string().nullish(),
});

const apiKeySchema = z.object({ message: z.string().optional(), api_key: z.string() });

const documentSchema = z.object({
  id: z.number(),
  file_name: z.string().nullish(),
  file_type: z.string().nullish(),
  status: z.string(),
  uploaded_at: z.string().nullish(),
});
export type KbDocument = z.infer<typeof documentSchema>;

const documentListSchema = z.object({ documents: z.array(documentSchema) });

const queuedSchema = z.object({
  document_id: z.number(),
  file_name: z.string().nullish(),
  source_url: z.string().nullish(),
  status: z.string().optional(),
});

const documentStatusSchema = z.object({ id: z.number(), status: z.string() });

const chatMessageSchema = z.object({ sender: z.enum(["user", "bot"]), text: z.string() });
export type ChatMessage = z.infer<typeof chatMessageSchema>;

const chatReplySchema = z.object({ conversation_id: z.string(), reply: z.string() });

const historySchema = z.object({
  conversation_id: z.string().nullish(),
  messages: z.array(chatMessageSchema),
});

const companySchema = z.object({
  id: z.number(),
  company_name: z.string(),
  email: z.string(),
  is_approved: z.boolean(),
  allowed_domain: z.string().nullish(),
  color: z.string().nullish(),
  created_at: z.string().nullish(),
});
export type AdminCompany = z.infer<typeof companySchema>;

const companyListSchema = z.object({ companies: z.array(companySchema) });

const toggleSchema = z.object({
  message: z.string().optional(),
  company_id: z.number(),
  is_approved: z.boolean(),
});

const tokenSchema = z.object({ valid: z.boolean() });

function fileForm(file: File): FormData {
  const form = new FormData();
  form.append("file", file);
  return form;
}

// ---------- Endpoints ----------

export const api = {
  // Auth
  register: (input: { company_name: string; email: string; password: string }) =>
    request("/companies/auth/register", registerSchema, { method: "POST", json: input }),
  login: (input: { email: string; password: string }) =>
    request("/companies/auth/login", loginSchema, { method: "POST", json: input }),
  logout: () => request("/companies/auth/logout", messageSchema, { method: "POST" }),
  forgotPassword: (email: string) =>
    request("/companies/auth/forgot-password", messageSchema, { method: "POST", json: { email } }),
  checkResetToken: async (token: string): Promise<boolean> => {
    try {
      const result = await request("/companies/auth/check-reset-token", tokenSchema, {
        query: { token },
      });
      return result.valid;
    } catch (error) {
      if (error instanceof ApiError && error.status === 400) return false;
      throw error;
    }
  },
  resetPassword: (input: { token: string; new_password: string }) =>
    request("/companies/auth/reset-password", messageSchema, { method: "POST", json: input }),
  changePassword: (input: { current_password: string; new_password: string }) =>
    request("/companies/auth/change-password", messageSchema, {
      method: "POST",
      json: input,
      session: true,
    }),

  // Company
  getSettings: () => request("/companies/company/settings", settingsSchema, { session: true }),
  updateSettings: (input: { allowed_domain?: string; color?: string }) =>
    request("/companies/company/settings", settingsUpdateSchema, {
      method: "PATCH",
      json: input,
      session: true,
    }),
  revokeApiKey: () =>
    request("/companies/company/revoke-api-key", apiKeySchema, { method: "POST", session: true }),

  // Knowledge base
  listDocuments: () => request("/kb/list", documentListSchema, { session: true }),
  uploadDocument: (file: File) =>
    request("/kb/upload", queuedSchema, { method: "POST", form: fileForm(file), session: true }),
  addUrl: (url: string) =>
    request("/kb/url", queuedSchema, { method: "POST", json: { url }, session: true }),
  replaceDocument: (id: number, file: File) =>
    request(`/kb/replace/${id}`, queuedSchema, {
      method: "POST",
      form: fileForm(file),
      session: true,
    }),
  deleteDocument: (id: number) =>
    request(`/kb/delete/${id}`, messageSchema, { method: "DELETE", session: true }),
  documentStatus: (id: number) =>
    request(`/kb/documents/${id}/status`, documentStatusSchema, { session: true }),

  // Chat (authenticated by API key, not by session)
  sendChat: (input: { api_key: string; message: string; conversation_id: string | null }) =>
    request("/chat", chatReplySchema, { method: "POST", json: input }),
  conversationHistory: (apiKey: string, conversationId: string | null) =>
    request("/conversation-history", historySchema, {
      query: conversationId
        ? { api_key: apiKey, conversation_id: conversationId }
        : { api_key: apiKey },
    }),

  // Super admin
  listCompanies: () =>
    request("/companies/admin/companies", companyListSchema, { session: true }),
  toggleApproval: (input: { company_id: number; is_approved: boolean }) =>
    request("/companies/admin/toggle-approval", toggleSchema, {
      method: "PATCH",
      json: input,
      session: true,
    }),
};
