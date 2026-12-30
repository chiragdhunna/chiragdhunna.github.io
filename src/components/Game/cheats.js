export const CHEATS = [
  { code: "HIREME", name: "Fireworks over the city" },
  { code: "WANTED", name: "Five stars and a helicopter" },
  { code: "FLAMINGO", name: "Call the flock" },
  { code: "GATOR", name: "Swap the car for an alligator" },
  { code: "NITRO", name: "Free nitro" },
];

const LONGEST = Math.max(...CHEATS.map(({ code }) => code.length));

export const findCheat = (text) => {
  const typed = String(text || "").toUpperCase().replace(/[^A-Z]/g, "");
  return CHEATS.find(({ code }) => code === typed) || null;
};

/**
 * Follows single key presses. Returns the text to remember, and the cheat if
 * the last keys spell one.
 */
export function typeCheat(buffer, key) {
  if (!/^[a-z]$/i.test(key)) return { buffer: "", cheat: null };
  const next = (buffer + key.toUpperCase()).slice(-LONGEST);
  const cheat = CHEATS.find(({ code }) => next.endsWith(code)) || null;
  return { buffer: cheat ? "" : next, cheat };
}
