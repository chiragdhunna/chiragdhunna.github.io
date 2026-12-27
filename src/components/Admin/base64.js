/** Unicode-safe base64 for GitHub file contents (emoji, accents, dashes). */

export function toBase64(text) {
  return btoa(unescape(encodeURIComponent(text)));
}

/**
 * atob() alone returns raw bytes, not text. Without the UTF-8 step every load
 * and save would garble special characters a little more.
 */
export function fromBase64(base64) {
  const binary = atob(base64.replace(/\s/g, ""));
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}
