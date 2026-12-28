import test from "node:test";
import assert from "node:assert";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { isAllowedPath, isAuthorized } from "../../workers/auth.js";
import { issueToken } from "../components/Admin/auth.js";

const SECRET = "test-secret";
const DATA = "public/data/projects.json";

globalThis.sessionStorage ??= { setItem() {}, getItem() {}, removeItem() {} };

const encode = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
async function sign(payload, { secret = SECRET, header = { alg: "HS256" } } = {}) {
  const message = `${encode(header)}.${encode(payload)}`;
  const key = await crypto.subtle.importKey(
    "raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"],
  );
  const signature = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(message));
  return `${message}.${Buffer.from(signature).toString("base64url")}`;
}
const later = () => Math.floor(Date.now() / 1000) + 600;

test("CMS auth: accepts the token the login page really creates", async () => {
  assert.ok(await isAuthorized(`Bearer ${await issueToken(SECRET)}`, SECRET));
  assert.ok(!(await isAuthorized(`Bearer ${await issueToken("wrong")}`, SECRET)));
});

test("CMS auth: rejects missing, forged, expired and unsigned tokens", async () => {
  const good = { exp: later(), type: "admin" };
  const valid = await sign(good);
  const [head, , signature] = valid.split(".");
  const bad = {
    missing: null,
    empty: "Bearer ",
    garbage: "Bearer a.b.c",
    "no scheme": valid,
    "wrong secret": `Bearer ${await sign(good, { secret: "x" })}`,
    expired: `Bearer ${await sign({ ...good, exp: 1 })}`,
    "no expiry": `Bearer ${await sign({ type: "admin" })}`,
    "wrong type": `Bearer ${await sign({ ...good, type: "user" })}`,
    "changed payload": `Bearer ${head}.${encode({ ...good, exp: later() + 9999 })}.${signature}`,
    "alg none": `Bearer ${await sign(good, { header: { alg: "none" } })}`,
    "unsigned fallback": `Bearer ${encode({ alg: "none" })}.${encode(good)}.fallback`,
  };
  assert.ok(await isAuthorized(`Bearer ${valid}`, SECRET));
  for (const [name, header] of Object.entries(bad)) {
    assert.strictEqual(await isAuthorized(header, SECRET), false, name);
  }
  assert.strictEqual(await isAuthorized(`Bearer ${valid}`, undefined), false, "secret not set");
});

test("CMS auth: only content files can be touched", () => {
  for (const path of [
    DATA,
    "public/data/certs.json",
    "public/assets/certs/azure-fundamentals.pdf",
    "public/assets/projects/chat-go-logo.jpeg",
    "public/resume/Chirag_Dhunna.pdf",
  ]) assert.ok(isAllowedPath(path), path);
  for (const path of [
    ".github/workflows/deploy.yml",
    "src/App.jsx",
    "public/assets/projects/../../index.html",
    "public/assets/projects/x.js",
    "public/assets/projects/x.png?ref=y",
    "public/index.html",
    "",
    null,
    [DATA],
  ]) assert.ok(!isAllowedPath(path), String(path));
});

test("CMS Worker: nothing reaches GitHub without a valid login", async (t) => {
  const { outputFiles } = await build({
    entryPoints: [fileURLToPath(new URL("../../workers/index.ts", import.meta.url))],
    bundle: true, format: "esm", write: false,
  });
  const { default: worker } = await import(
    `data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString("base64")}`
  );
  t.mock.method(console, "log", () => {});
  t.mock.method(console, "error", () => {});
  const calls = [];
  t.mock.method(globalThis, "fetch", async (url, init) => {
    calls.push(`${init?.method ?? "GET"} ${url}`);
    return Response.json({ content: { sha: "new" }, sha: "old" });
  });
  const env = { ADMIN_SECRET: SECRET, GITHUB_PAT: "x", GITHUB_OWNER: "o", GITHUB_REPO: "r" };
  const send = (body, token, environment = env) =>
    worker.fetch(
      new Request("https://cms.test", {
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: JSON.stringify(body),
      }),
      environment,
    );
  const actions = [
    { action: "verify" },
    { action: "get", path: DATA },
    { action: "upload", path: DATA, content: "eA==" },
    { action: "delete-file", path: DATA, sha: "s" },
    { action: "dispatch", eventType: "x" },
  ];
  const token = await sign({ exp: later(), type: "admin" });

  for (const body of actions) {
    const refused = await send(body);
    assert.strictEqual(refused.status, 401, body.action);
    assert.ok(refused.headers.get("Access-Control-Allow-Origin"), "readable by the site");
    assert.strictEqual((await send(body, token, { ...env, ADMIN_SECRET: undefined })).status, 401);
  }
  assert.strictEqual((await send({ action: "upload", path: "src/App.jsx", content: "eA==" }, token)).status, 403);
  assert.deepStrictEqual(calls, []);

  assert.strictEqual((await send({ action: "verify" }, token)).status, 200);
  assert.strictEqual((await send({ action: "upload", path: DATA, content: "eA==" }, token)).status, 200);
  assert.strictEqual((await send({ action: "delete-file", path: DATA, sha: "s" }, token)).status, 200);
  assert.ok(calls.some((call) => call.startsWith("PUT")) && calls.some((call) => call.startsWith("DELETE")));
});
