import { useSyncExternalStore } from "react";

// What a visitor has done on this site. Kept in their own browser only.
export const PROGRESS_KEY = "progress";
export const TROPHY_EVENT = "game:trophy";
export const FLAMINGOS = ["about", "stack", "projects", "certs", "contact"];
export const CREW = ["engineer", "cloud", "comic", "explorer"];

export const TROPHIES = [
  { id: "about", name: "The Backstory", how: "Drive to the About section" },
  { id: "stack", name: "The Arsenal", how: "Drive to the tech stack" },
  { id: "projects", name: "The Missions", how: "Drive to the projects" },
  { id: "certs", name: "The Trophies", how: "Drive to the certifications" },
  { id: "contact", name: "Most Wanted", how: "Reach the contact section" },
  { id: "nitro", name: "Burning Rubber", how: "Hit the nitro" },
  { id: "crew", name: "Meet the Crew", how: "Play as all four Chirags" },
  { id: "briefing", name: "Read the Brief", how: "Open a mission briefing" },
  { id: "run", name: "The Interview Run", how: "Finish the driving game" },
  { id: "flamingos", name: "Birdwatcher", how: "Find the five flamingos hidden on the page" },
  { id: "radio", name: "Good Taste", how: "Turn on the car radio" },
  { id: "daynight", name: "Night and Day", how: "Switch between dark and light" },
  { id: "cheat", name: "Inside Job", how: "Enter a cheat code" },
  { id: "resume", name: "Got the Goods", how: "Download the resume" },
  { id: "offer", name: "The Offer", how: "Write Chirag an offer" },
];

const EMPTY = { trophies: [], flamingos: [], crew: [], best: 0 };
const only = (list, allowed) =>
  Array.isArray(list) ? allowed.filter((id) => list.includes(id)) : [];

/** Reads saved progress. Anything broken or unknown is dropped, never thrown. */
export function parseProgress(text) {
  let saved;
  try {
    saved = JSON.parse(text);
  } catch {
    saved = null;
  }
  if (!saved || typeof saved !== "object") return EMPTY;
  return {
    trophies: only(saved.trophies, TROPHIES.map(({ id }) => id)),
    flamingos: only(saved.flamingos, FLAMINGOS),
    crew: only(saved.crew, CREW),
    best: Number.isFinite(saved.best) && saved.best > 0 ? Math.floor(saved.best) : 0,
  };
}

/** Adds one item to a list in the progress. Returns the same object if it was there. */
export function collect(state, list, id) {
  const allowed = { trophies: TROPHIES.map((t) => t.id), flamingos: FLAMINGOS, crew: CREW }[list];
  if (!allowed.includes(id) || state[list].includes(id)) return state;
  const next = { ...state, [list]: [...state[list], id] };
  if (list !== "trophies" && next[list].length === allowed.length) {
    return collect(next, "trophies", list);
  }
  return next;
}

export function completion(state) {
  return Math.floor((state.trophies.length / TROPHIES.length) * 100);
}

let current = null;
const listeners = new Set();

function read() {
  if (current) return current;
  try {
    current = parseProgress(localStorage.getItem(PROGRESS_KEY));
  } catch {
    current = EMPTY;
  }
  return current;
}

function save(next) {
  const before = read();
  if (next === before) return;
  current = next;
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(next));
  } catch {
    // Storage can be blocked; progress then lasts for this visit.
  }
  listeners.forEach((listener) => listener());
  next.trophies
    .filter((id) => !before.trophies.includes(id))
    .forEach((id) => {
      const trophy = TROPHIES.find((entry) => entry.id === id);
      window.dispatchEvent(
        new CustomEvent(TROPHY_EVENT, { detail: { ...trophy, percent: completion(next) } }),
      );
    });
}

export const unlock = (id) => save(collect(read(), "trophies", id));
export const meetCrew = (id) => save(collect(read(), "crew", id));
export const findFlamingo = (id) => save(collect(read(), "flamingos", id));
export const resetProgress = () => save(EMPTY);

/** Stores a run's score and says whether it beat the best one. */
export function saveScore(score) {
  const state = read();
  if (score <= state.best) return false;
  save({ ...state, best: score });
  return true;
}

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useProgress() {
  return useSyncExternalStore(subscribe, read);
}
