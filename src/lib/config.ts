// Public address of the KB Chatbot backend. Used only for things a visitor's
// browser loads directly from it (the widget script). All API calls go through
// the same-origin proxy at /api/kb (see src/routes/api/kb/$.ts).
const fromEnv: unknown = import.meta.env["VITE_API_BASE_URL"];

export const API_BASE_URL = (
  typeof fromEnv === "string" && fromEnv.length > 0 ? fromEnv : "https://chatbot.mati-rehman.com"
).replace(/\/+$/, "");

export const API_PROXY_PREFIX = "/api/kb";
export const MAX_CHAT_MESSAGE_LENGTH = 1000;
