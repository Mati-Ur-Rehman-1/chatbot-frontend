// Rules from the KB Chatbot API for company settings.

/** Removes a pasted protocol and trailing slashes: "https://Example.com/" -> "example.com". */
export function normalizeDomain(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/\/+$/, "");
}

/** Returns an error message, or null when the domain is acceptable. */
export function validateDomain(domain: string): string | null {
  if (domain.length === 0) return "Enter a domain, for example example.com.";
  if (/\s/.test(domain)) return "A domain can't contain spaces.";
  if (domain.includes("/")) return "Enter only the domain, without a path or slashes.";
  if (!domain.includes(".")) return "A domain needs a dot, for example example.com.";
  return null;
}

/** Returns an error message, or null when the colour is a lowercase hex value like #4f46e5. */
export function validateColor(color: string): string | null {
  if (!/^#[0-9a-f]{6}$/.test(color)) return "Use a lowercase hex colour like #4f46e5.";
  return null;
}

export const MIN_PASSWORD_LENGTH = 8;

export function validateNewPassword(password: string, confirmation: string): string | null {
  if (password.length < MIN_PASSWORD_LENGTH) {
    return `Use at least ${MIN_PASSWORD_LENGTH} characters.`;
  }
  if (password !== confirmation) return "The two passwords don't match.";
  return null;
}
