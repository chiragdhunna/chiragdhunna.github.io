/** Request checks for the CMS Worker. */

function decode(part) {
  const base64 = part.replace(/-/g, "+").replace(/_/g, "/");
  return Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));
}

const decodeJson = (part) => JSON.parse(new TextDecoder().decode(decode(part)));

/**
 * True only for an unexpired admin token signed with the secret. Anything
 * unexpected, including a missing secret, counts as not allowed.
 */
export async function isAuthorized(header, secret, now = Date.now() / 1000) {
  try {
    if (!secret) return false;
    const [, token] = /^Bearer ([\w-]+\.[\w-]+\.[\w-]+)$/.exec(header ?? "") ?? [];
    if (!token) return false;

    const [head, body, signature] = token.split(".");
    if (decodeJson(head).alg !== "HS256") return false;

    const encoder = new TextEncoder();
    // The usage must be "verify": an earlier version said "sign", which made
    // every check fail.
    const key = await crypto.subtle.importKey(
      "raw",
      encoder.encode(secret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["verify"],
    );
    const valid = await crypto.subtle.verify(
      "HMAC",
      key,
      decode(signature),
      encoder.encode(`${head}.${body}`),
    );
    if (!valid) return false;

    const { exp, type } = decodeJson(body);
    return type === "admin" && typeof exp === "number" && exp > now;
  } catch {
    return false;
  }
}

const ALLOWED_PATHS = [
  /^public\/data\/(certs|projects)\.json$/,
  /^public\/assets\/(certs|projects)\/\w[\w.-]*\.(jpe?g|png|webp|pdf)$/i,
  /^public\/resume\/Chirag_Dhunna\.pdf$/,
];

/** The CMS only ever touches its own content, never code or workflows. */
export function isAllowedPath(path) {
  return (
    typeof path === "string" &&
    !path.includes("..") &&
    ALLOWED_PATHS.some((pattern) => pattern.test(path))
  );
}
