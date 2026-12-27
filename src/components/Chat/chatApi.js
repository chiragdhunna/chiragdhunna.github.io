/** Talks to the chat Worker (workers/chat/index.js). No React in here. */

export const CHAT_URL =
  import.meta.env?.VITE_CHAT_URL ||
  "https://portfolio-chat-worker.chigsdroid.workers.dev";

export const MAX_QUESTION = 500;
const MAX_HISTORY = 6;
const TIMEOUT_MS = 30_000;

const ERROR_TEXT = {
  rate_limited: "That's a lot of questions at once. Please try again in a minute.",
  daily_limit:
    "I've reached my free limit for today. Please try again tomorrow, or see the resume page.",
};
const DEFAULT_ERROR =
  "I can't answer right now. Please try again shortly, or see the resume page.";

/** Failed exchanges stay visible but are never sent back to the model. */
export function toHistory(messages) {
  return messages
    .filter((message, i) => !message.error && !messages[i + 1]?.error)
    .slice(-MAX_HISTORY)
    .map(({ role, content }) => ({ role, content }));
}

export async function askChat(messages, fetchImpl = fetch) {
  // Not AbortSignal.timeout(): older TVs and iPhones do not have it.
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  let code;
  try {
    const response = await fetchImpl(CHAT_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages: toHistory(messages) }),
      signal: controller.signal,
    });
    const data = await response.json();
    if (response.ok && data.answer) {
      return { role: "assistant", content: data.answer, links: data.links ?? [] };
    }
    code = data.error;
  } catch {
    // Offline, timed out or not JSON: use the default message.
  } finally {
    clearTimeout(timer);
  }
  return { role: "assistant", content: ERROR_TEXT[code] ?? DEFAULT_ERROR, error: true };
}

/** Split text into plain strings and { href, label } links. */
export function splitLinks(text) {
  const pattern = /https?:\/\/[^\s<>"')\]]+|[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g;
  const parts = [];
  let last = 0;
  for (const match of text.matchAll(pattern)) {
    const label = match[0].replace(/[.,;:!?]+$/, "");
    if (match.index > last) parts.push(text.slice(last, match.index));
    parts.push({ label, href: label.startsWith("http") ? label : `mailto:${label}` });
    last = match.index + label.length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}
