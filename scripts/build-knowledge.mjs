/**
 * Collects everything the chatbot may talk about (resume, projects, certs and
 * a few profile facts) into public/data/chat-knowledge.json.
 *
 * Runs before every dev server and production build. The chat Worker reads the
 * published file, so new content reaches the bot without redeploying it.
 */
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const RESUME = "public/resume/Chirag_Dhunna.pdf";
const OUTPUT = "public/data/chat-knowledge.json";
const MAX_DESCRIPTION = 700;

// Facts that are on the site but not in the resume or the JSON data.
export const PROFILE = [
  "Professional focus: AI and cloud engineering.",
  "Hobbies: playing games, performing stand-up comedy, travelling and exploring.",
  "Email: chiragdhunna2468@gmail.com",
  "GitHub: https://github.com/chiragdhunna",
  "LinkedIn: https://www.linkedin.com/in/chiragdhunna/",
  "X (Twitter): https://x.com/ChiragDhunna",
  "Resume page: https://chiragdhunna.github.io/resume",
];

/** Drop mis-decoded characters, collapse whitespace and cap the length. */
export function cleanText(text, max = Infinity) {
  const cleaned = String(text ?? "")
    .replace(/[\u0080-\u00ff\ufffd]{2,}/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return cleaned.length > max
    ? `${cleaned.slice(0, max).replace(/\s+\S*$/, "")}...`
    : cleaned;
}

/** The phone number stays in the PDF; a public bot should not hand it out. */
export function removePhoneNumbers(text) {
  return text.replace(/\+\d[\d\s()-]{8,}\d/g, "");
}

/** Rebuild lines from positioned PDF text items. */
export function itemsToLines(items) {
  const lines = [];
  let y = null;
  for (const item of items) {
    if (!item.str) continue;
    const itemY = item.transform[5];
    if (y === null || Math.abs(itemY - y) > 2) {
      lines.push("");
      y = itemY;
    }
    lines[lines.length - 1] += item.str;
  }
  return lines.map((line) => line.replace(/\s+/g, " ").trim()).filter(Boolean);
}

async function readResume(file) {
  const { default: pdfjs } = await import("pdfjs-dist/legacy/build/pdf.js");
  const pdf = await pdfjs.getDocument({
    data: new Uint8Array(await readFile(file)),
    useSystemFonts: true,
    verbosity: 0,
  }).promise;

  const lines = [];
  for (let n = 1; n <= pdf.numPages; n += 1) {
    const page = await pdf.getPage(n);
    lines.push(...itemsToLines((await page.getTextContent()).items));
  }
  return lines.join("\n");
}

export function buildKnowledge({ resume, projects, certs }) {
  return {
    profile: PROFILE,
    resume: removePhoneNumbers(resume),
    projects: projects.map((project) => ({
      name: cleanText(project.name),
      description: cleanText(project.description, MAX_DESCRIPTION),
      categories: project.categories ?? [],
      code: project.ghLink || null,
      demo: project.demoLink || null,
    })),
    certs: certs.map((cert) => `${cleanText(cert.name)} (${cert.issuer})`),
  };
}

async function main() {
  const readJson = async (file) =>
    JSON.parse(await readFile(path.join(ROOT, file), "utf8"));

  const resume = await readResume(path.join(ROOT, RESUME));
  // A scanned or broken PDF would leave the bot without its main source.
  if (resume.length < 500) {
    throw new Error(`Only ${resume.length} characters of text in ${RESUME}`);
  }

  const knowledge = buildKnowledge({
    resume,
    projects: await readJson("public/data/projects.json"),
    certs: await readJson("public/data/certs.json"),
  });
  await writeFile(path.join(ROOT, OUTPUT), JSON.stringify(knowledge));
  console.log(
    `Chat knowledge: ${resume.length} resume characters, ${knowledge.projects.length} projects, ${knowledge.certs.length} certifications`,
  );
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  await main();
}
