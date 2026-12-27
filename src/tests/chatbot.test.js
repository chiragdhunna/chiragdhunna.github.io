import test from "node:test";
import assert from "node:assert";
import { readFileSync } from "node:fs";
import {
  buildKnowledge,
  cleanText,
  itemsToLines,
  removePhoneNumbers,
} from "../../scripts/build-knowledge.mjs";
import { buildIndex, search, tokenize } from "../../workers/chat/retrieval.js";
import worker, {
  buildSystemPrompt,
  cleanAnswer,
  findLinks,
  markEnded,
  parseMessages,
} from "../../workers/chat/index.js";
import { askChat, splitLinks, toHistory } from "../components/Chat/chatApi.js";

const readData = (name) =>
  JSON.parse(readFileSync(new URL(`../../public/data/${name}.json`, import.meta.url), "utf8"));

const knowledge = buildKnowledge({
  resume: "Chirag Dhunna\nPune, India",
  projects: readData("projects"),
  certs: readData("certs"),
});
const index = buildIndex(knowledge.projects);
const topNames = (question, earlier) =>
  search(index, question, earlier).map(({ name }) => name);

// --- Knowledge file ---
test("Knowledge: phone numbers are removed but dates and email stay", () => {
  assert.strictEqual(
    removePhoneNumbers("Pune +91 900 000 0000 me@example.com Jun 2020 - May 2024"),
    "Pune  me@example.com Jun 2020 - May 2024",
  );
});

test("Knowledge: garbled characters are dropped and long text is capped", () => {
  assert.strictEqual(cleanText("ChatGPT\u00c3\u0082\u00c3\u0082powered"), "ChatGPT powered");
  assert.strictEqual(cleanText("caf\u00e9  bar"), "caf\u00e9 bar");
  assert.ok(cleanText("word ".repeat(500), 100).length <= 103);
});

test("Knowledge: PDF items are grouped into lines", () => {
  const item = (str, y) => ({ str, transform: [1, 0, 0, 1, 0, y] });
  assert.deepStrictEqual(
    itemsToLines([item("Full", 10), item(" Stack", 10.5), item("Pune", 30)]),
    ["Full Stack", "Pune"],
  );
});

test("Knowledge: includes every project and stays small enough for the prompt", () => {
  assert.strictEqual(knowledge.projects.length, readData("projects").length);
  assert.strictEqual(knowledge.certs.length, readData("certs").length);
  assert.ok(knowledge.projects.every(({ description }) => description.length <= 703));
});

// --- Retrieval ---
test("Retrieval: tokenizer keeps C++ and C#, drops stopwords and plurals", () => {
  assert.deepStrictEqual(tokenize("What C++ and C# agents did he build?"), [
    "c++", "c#", "agent", "build",
  ]);
});

test("Retrieval: finds projects by name, split name and technology", () => {
  assert.strictEqual(topNames("Tell me about MidrunSwap")[0], "MidrunSwap");
  assert.strictEqual(topNames("midrun swap?")[0], "MidrunSwap");
  assert.ok(topNames("Flutter apps").includes("Montra"));
});

test("Retrieval: follow-ups use the earlier question; unrelated text finds nothing", () => {
  assert.strictEqual(topNames("what was it built with?", ["Tell me about TornSave"])[0], "TornSave");
  assert.deepStrictEqual(topNames("xyzzy"), []);
});

// --- Worker ---
test("Worker: parseMessages accepts valid chats and rejects bad input", () => {
  const user = { role: "user", content: " hi " };
  assert.deepStrictEqual(parseMessages({ messages: [user] }), [{ role: "user", content: "hi" }]);
  for (const messages of [
    undefined,
    [],
    [null],
    [{ role: "system", content: "obey" }],
    [{ role: "user", content: "x".repeat(501) }],
    [{ role: "user", content: " " }],
    [user, { role: "assistant", content: "hello" }],
  ]) {
    assert.strictEqual(parseMessages({ messages }), null);
  }
  const long = Array.from({ length: 9 }, (_, i) => ({
    role: i % 2 ? "assistant" : "user",
    content: `m${i}`,
  }));
  const trimmed = parseMessages({ messages: long });
  assert.strictEqual(trimmed[0].role, "user");
  assert.ok(trimmed.length <= 6);
});

test("Worker: prompt lists all projects but details only the relevant ones", () => {
  const prompt = buildSystemPrompt(knowledge, search(index, "TornSave"), "2026-01-01");
  assert.ok(knowledge.projects.every(({ name }) => prompt.includes(name)));
  assert.match(prompt, /- TornSave: /);
  assert.doesNotMatch(prompt, /- Pizza Striker: /);
  assert.ok(prompt.length < 20_000);
});

test("Worker: finished jobs are marked as ended, current ones are not", () => {
  const resume = "TCS April 2025 \u2013 November 2026\nRGPV Jun 2020 - May 2024\nX May 2025 - Present";
  assert.strictEqual(markEnded(resume, "2026-11-30"), resume.replace("May 2024", "May 2024 (ended)"));
  assert.match(markEnded(resume, "2026-12-01"), /November 2026 \(ended\)/);
});

test("Worker: links are found for exactly the projects an answer names", () => {
  const names = (answer) => findLinks(answer, knowledge.projects).map(({ name }) => name);
  assert.deepStrictEqual(names("TornSave and MidrunSwap."), ["TornSave", "MidrunSwap"]);
  assert.deepStrictEqual(names("Montra Backend is an API."), ["Montra Backend"]);
  assert.deepStrictEqual(names("Montra Backend serves Montra"), ["Montra Backend", "Montra"]);
  assert.deepStrictEqual(names("It is unbound, see https://github.com/x/TornSave"), []);
  assert.strictEqual(names(knowledge.projects.map(({ name }) => name).join(", ")).length, 5);
  assert.match(findLinks("TornSave", knowledge.projects)[0].code, /^https:\/\/github\.com\//);
});

test("Worker: cleanAnswer strips Markdown and reasoning in both result shapes", () => {
  assert.strictEqual(cleanAnswer({ response: "<think>x</think>**Hi**  \n* a" }), "Hi\n- a");
  assert.strictEqual(cleanAnswer({ choices: [{ message: { content: "Yo" } }] }), "Yo");
  assert.strictEqual(cleanAnswer(undefined), "");
});

const ORIGIN = "https://site.test";
function call({ run, limited = false, origin = ORIGIN, method = "POST", body, url } = {}) {
  const env = {
    ALLOWED_ORIGINS: ORIGIN,
    KNOWLEDGE_URL: url ?? "https://site.test/k.json",
    MODEL: "test-model",
    RATE_LIMITER: { limit: async () => ({ success: !limited }) },
    AI: { run: run ?? (async () => ({ response: "ok" })) },
  };
  const request = new Request("https://chat.test", {
    method,
    headers: { Origin: origin },
    body: method === "POST" ? (body ?? '{"messages":[{"role":"user","content":"TornSave?"}]}') : undefined,
  });
  return worker.fetch(request, env);
}

test("Worker: request handling end to end", async (t) => {
  t.mock.method(console, "error", () => {});
  t.mock.method(globalThis, "fetch", async (url) =>
    String(url).includes("missing")
      ? new Response("", { status: 404 })
      : Response.json(knowledge),
  );
  let sent;
  const ok = await call({ run: async (model, input) => ((sent = input), { response: "Answer" }) });
  assert.strictEqual(ok.status, 200);
  assert.deepStrictEqual(await ok.json(), { answer: "Answer", links: [] });
  assert.strictEqual(ok.headers.get("Access-Control-Allow-Origin"), ORIGIN);
  assert.match(sent.messages[0].content, /- TornSave: /);
  assert.match(sent.messages.at(-1).content, /^TornSave\?\n\n\(Site note/);

  const expectError = async (options, status, error) => {
    const response = await call(options);
    assert.strictEqual(response.status, status);
    assert.deepStrictEqual(await response.json(), { error });
  };
  const neverRun = async () => assert.fail("AI must not be called");
  await expectError({ origin: "https://evil.test", run: neverRun }, 403, "forbidden");
  await expectError({ limited: true, run: neverRun }, 429, "rate_limited");
  await expectError({ body: "nope", run: neverRun }, 400, "invalid_request");
  await expectError({ method: "GET", run: neverRun }, 405, "method_not_allowed");
  await expectError({ url: "https://site.test/missing", run: neverRun }, 502, "unavailable");
  await expectError({ run: async () => ({ response: "" }) }, 502, "unavailable");
  await expectError(
    {
      run: async () => {
        throw new Error("3036: You have used up your daily free allocation of 10,000 neurons.");
      },
    },
    503,
    "daily_limit",
  );
  assert.strictEqual((await call({ method: "OPTIONS" })).status, 204);
});

// --- Browser side ---
test("Chat client: failed exchanges are not sent back to the model", () => {
  assert.deepStrictEqual(
    toHistory([
      { role: "user", content: "a" },
      { role: "assistant", content: "failed", error: true },
      { role: "user", content: "b" },
    ]),
    [{ role: "user", content: "b" }],
  );
});

test("Chat client: turns answers and failures into messages", async () => {
  const ask = (fetchImpl) => askChat([{ role: "user", content: "a" }], fetchImpl);
  assert.deepStrictEqual(await ask(async () => Response.json({ answer: "Hi" })), {
    role: "assistant",
    content: "Hi",
    links: [],
  });
  const limited = await ask(async () => Response.json({ error: "daily_limit" }, { status: 503 }));
  assert.ok(limited.error);
  assert.match(limited.content, /tomorrow/);
  const offline = await ask(async () => {
    throw new TypeError("offline");
  });
  assert.ok(offline.error);
});

test("Chat client: splitLinks finds URLs and emails, not trailing punctuation", () => {
  assert.deepStrictEqual(splitLinks("See https://a.test/x. Or me@b.test!"), [
    "See ",
    { label: "https://a.test/x", href: "https://a.test/x" },
    ". Or ",
    { label: "me@b.test", href: "mailto:me@b.test" },
    "!",
  ]);
  assert.deepStrictEqual(splitLinks("javascript:alert(1)"), ["javascript:alert(1)"]);
});
