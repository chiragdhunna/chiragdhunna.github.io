export const EMAIL = "chiragdhunna2468@gmail.com";

export const ROLES = ["AI Engineer", "Cloud Engineer", "Backend Engineer", "MLOps Engineer"];
export const TERMS = ["Full-time", "Contract", "Freelance project", "Just a chat"];

/** A mailto: link with the offer already written, for the visitor to finish. */
export function offerLink({ role, terms, company = "" }) {
  const from = company.trim().replace(/\s+/g, " ");
  const chat = terms === "Just a chat";
  const subject = chat
    ? `A chat about ${role} work${from ? ` at ${from}` : ""}`
    : `${role}, ${terms.toLowerCase()}${from ? ` at ${from}` : ""}`;
  const body = [
    "Hi Chirag,",
    "",
    chat
      ? `I saw your portfolio and would like to talk about ${role} work${from ? ` at ${from}` : ""}.`
      : `I saw your portfolio and would like to talk about a role${from ? ` at ${from}` : ""}: ${role} (${terms.toLowerCase()}).`,
    "",
    "Here is a little about it:",
    "",
    "",
    "When could you speak?",
  ].join("\r\n");
  return `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
