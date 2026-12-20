/** Per-page metadata for a route's head(). Console pages pass noindex. */
export function pageHead(title: string, description: string, options: { noindex?: boolean } = {}) {
  const fullTitle = `${title} | KB Chatbot`;
  const meta = [
    { title: fullTitle },
    { name: "description", content: description },
    { property: "og:title", content: fullTitle },
    { property: "og:description", content: description },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ];
  if (options.noindex) meta.push({ name: "robots", content: "noindex" });
  return { meta };
}
