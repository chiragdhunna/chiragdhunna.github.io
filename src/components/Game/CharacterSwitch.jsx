import React, { useEffect, useRef, useState } from "react";
import Character from "./Character";
import { CREW, meetCrew, useProgress } from "./progress";
import { playEffect } from "./audio";

const CAST = {
  engineer: {
    name: "The Engineer",
    line: "Builds AI agents, RAG systems and LLM workflows, most recently at TCS.",
    ability: "Turns a vague request into an agent that can be tested.",
    facts: ({ projects }) => [
      [projects("AI"), "AI projects"],
      [projects("LLM"), "LLM projects"],
      [projects("MLOps"), "MLOps projects"],
    ],
  },
  cloud: {
    name: "The Cloud Runner",
    line: "Runs the backends those agents depend on, on AWS and Azure.",
    ability: "Holds a role-based certificate from both clouds, so nobody has to pick a side.",
    facts: ({ certs }) => [
      [certs("Microsoft"), "Azure certificates"],
      [certs("AWS"), "AWS certificates"],
      ["99.9%", "uptime systems"],
    ],
  },
  comic: {
    name: "The Comic",
    line: "Performs stand-up comedy when the laptop is closed.",
    ability: "Can explain a system to a room full of strangers and keep them awake.",
    facts: () => [["1", "microphone"], ["0", "slides needed"], ["Yes", "to sprint demos"]],
  },
  explorer: {
    name: "The Explorer",
    line: "Plays games, travels, and always finishes the side quests.",
    ability: "Drops into an unknown map, or an unknown codebase, and finds the way out.",
    facts: ({ projects }) => [
      [projects("All"), "projects on this page"],
      ["Pune", "home base"],
      ["Open", "to new maps"],
    ],
  },
};

function CharacterSwitch({ countProjects, countCerts }) {
  const [who, setWho] = useState("engineer");
  const { crew } = useProgress();
  const panelRef = useRef(null);
  const tabsRef = useRef(null);
  const person = CAST[who];
  const facts = person.facts({ projects: countProjects, certs: countCerts });

  // Heads turn a little towards the cursor.
  useEffect(() => {
    const panel = panelRef.current;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;
    const look = (event) => {
      if (event.pointerType === "touch") return;
      const box = panel.getBoundingClientRect();
      if (box.bottom < 0 || box.top > window.innerHeight) return;
      const x = Math.max(-1, Math.min(1, (event.clientX - box.left - box.width * 0.3) / (box.width * 0.6)));
      const y = Math.max(-1, Math.min(1, (event.clientY - box.top - box.height * 0.4) / box.height));
      panel.style.setProperty("--look-x", x.toFixed(3));
      panel.style.setProperty("--look-y", y.toFixed(3));
    };
    window.addEventListener("pointermove", look, { passive: true });
    return () => window.removeEventListener("pointermove", look);
  }, []);

  // An animated drawing costs time even where nobody sees it.
  useEffect(() => {
    if (!window.IntersectionObserver) return undefined;
    const panel = panelRef.current;
    const observer = new IntersectionObserver(([entry]) =>
      panel.classList.toggle("is-away", !entry.isIntersecting),
    );
    observer.observe(panel);
    return () => observer.disconnect();
  }, []);

  const choose = (id) => {
    // Looking at the first one counts as soon as the visitor starts switching.
    meetCrew(who);
    meetCrew(id);
    playEffect("move");
    setWho(id);
  };

  const handleKey = (event) => {
    const move = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
    if (!move) return;
    event.preventDefault();
    const next = CREW[(CREW.indexOf(who) + move + CREW.length) % CREW.length];
    choose(next);
    tabsRef.current.querySelector(`[data-who="${next}"]`).focus();
  };

  return (
    <div className="cast" ref={panelRef} data-reveal>
      <div className="cast-stage" key={who}>
        <Character who={who} />
      </div>
      <div className="cast-side">
        <div className="cast-text" id="cast-panel" role="tabpanel" aria-labelledby={`cast-${who}`} key={who}>
          <p className="cast-role">Now playing as</p>
          <h3 className="cast-name">{person.name}</h3>
          <p className="cast-line">{person.line}</p>
          <p className="cast-ability">
            <strong>Special ability</strong>
            {person.ability}
          </p>
          <dl className="cast-facts">
            {facts.map(([value, label]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="cast-wheel" role="tablist" aria-label="Switch character" ref={tabsRef} onKeyDown={handleKey}>
          {CREW.map((id) => (
            <button
              key={id}
              id={`cast-${id}`}
              type="button"
              role="tab"
              data-who={id}
              className={`cast-pick ${crew.includes(id) ? "is-met" : ""}`}
              aria-selected={id === who}
              aria-controls="cast-panel"
              tabIndex={id === who ? 0 : -1}
              onClick={() => choose(id)}
            >
              <span className="cast-face">
                <Character who={id} />
              </span>
              <span>{CAST[id].name.replace("The ", "")}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export default CharacterSwitch;
