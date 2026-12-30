import React, { useEffect, useRef, useState } from "react";
import { AiOutlineClose } from "react-icons/ai";
import { FaArrowLeft, FaArrowRight, FaCar, FaPause } from "react-icons/fa";
import { MAX_LIVES, SKILLS, createRun, fireNitro, steer } from "./runRules";
import { RUN_EVENT } from "../Vice/ViceScene";
import { saveScore, unlock, useProgress } from "./progress";
import { playEffect } from "./audio";
import { EMAIL } from "./offer";
import useDialog from "./useDialog";
import "./RunGame.css";

const CRASHES = {
  legacy: "Hit by legacy code",
  scope: "Scope creep got you",
  debt: "Tech debt came due",
  saloon: "Mind the taxi",
  gator: "A gator in production",
  cones: "Road under construction",
};
const SOUNDS = { skill: "pickup", nitro: "pickup", smash: "crash", crash: "crash", won: "trophy" };

const show = (run) => ({
  got: [...run.got],
  lives: run.lives,
  nitro: run.nitro,
  score: run.score,
  boosting: run.boost > 0,
});

/** The driving game's screens and controls. The scene behind it does the drawing. */
function RunGame({ onClose }) {
  const [screen, setScreen] = useState("ready"); // ready, run, paused, won, lost
  const [hud, setHud] = useState(() => show(createRun()));
  const [shout, setShout] = useState(null);
  const [record, setRecord] = useState(false);
  const { best } = useProgress();
  const gameRef = useRef(null);
  const swipeRef = useRef(null);
  const screenRef = useRef(screen);
  screenRef.current = screen;

  const handleFrame = (run, events) => {
    events.forEach(({ type, label, kind }) => {
      if (SOUNDS[type]) playEffect(SOUNDS[type]);
      if (type === "skill") setShout({ text: label, good: true, id: run.time });
      if (type === "nitro") setShout({ text: "Nitro +1", good: true, id: run.time });
      if (type === "smash") setShout({ text: "Smashed it", good: true, id: run.time });
      if (type === "crash") setShout({ text: CRASHES[kind], good: false, id: run.time });
      if (type === "won" || type === "lost") {
        setRecord(saveScore(run.score));
        setScreen(type);
        if (type === "won") unlock("run");
      }
    });
    if (events.length || (run.boost > 0) !== gameRef.current.boosting) {
      gameRef.current.boosting = run.boost > 0;
      setHud(show(run));
    }
  };

  const connect = (game) => {
    gameRef.current = game;
    window.dispatchEvent(new CustomEvent(RUN_EVENT, { detail: game }));
  };

  const start = () => {
    const run = createRun();
    setHud(show(run));
    setShout(null);
    setRecord(false);
    setScreen("run");
    connect({ run, paused: false, boosting: false, onFrame: handleFrame });
  };

  const pause = (paused) => {
    if (!gameRef.current || !["run", "paused"].includes(screenRef.current)) return;
    gameRef.current.paused = paused;
    setScreen(paused ? "paused" : "run");
  };

  const move = (direction) => {
    if (screenRef.current !== "run") return;
    steer(gameRef.current.run, direction);
  };

  const nitro = () => {
    if (screenRef.current !== "run") return;
    if (fireNitro(gameRef.current.run)) {
      playEffect("nitro");
      setHud(show(gameRef.current.run));
    }
  };

  // Escape pauses first, and leaves from every other screen.
  const ref = useDialog(() => {
    if (screenRef.current === "run") pause(true);
    else onClose();
  });

  useEffect(() => {
    const root = document.documentElement;
    root.classList.add("is-running");
    // The road is visible behind the first screen too, with nothing on it yet.
    const idle = createRun();
    idle.phase = "idle";
    connect({ run: idle, paused: true, boosting: false, onFrame: () => {} });

    const handleKey = (event) => {
      if (event.ctrlKey || event.metaKey || event.altKey || screenRef.current !== "run") return;
      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
      if (key === "ArrowLeft" || key === "a") move(-1);
      else if (key === "ArrowRight" || key === "d") move(1);
      else if (key === " " || key === "ArrowUp" || key === "w") {
        if (!event.repeat) nitro();
      } else if (key === "p") pause(true);
      else return;
      event.preventDefault();
    };
    const handleHidden = () => {
      if (document.hidden) pause(true);
    };
    const handleBlur = () => pause(true);
    window.addEventListener("keydown", handleKey);
    window.addEventListener("blur", handleBlur);
    document.addEventListener("visibilitychange", handleHidden);
    return () => {
      root.classList.remove("is-running");
      window.removeEventListener("keydown", handleKey);
      window.removeEventListener("blur", handleBlur);
      document.removeEventListener("visibilitychange", handleHidden);
      connect(null);
    };
    // Everything used here reads refs, so it is set up once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // The next button to press takes the focus when the screen changes.
  useEffect(() => {
    if (screen === "run") ref.current.focus({ preventScroll: true });
    else ref.current.querySelector("[data-first]")?.focus({ preventScroll: true });
  }, [screen, ref]);

  // Tap a side to move there, or swipe across. Swiping up fires the nitro.
  const handleDown = (event) => {
    swipeRef.current = { x: event.clientX, y: event.clientY, used: false };
  };
  const handleMove = (event) => {
    const swipe = swipeRef.current;
    if (!swipe || swipe.used) return;
    const x = event.clientX - swipe.x;
    const y = event.clientY - swipe.y;
    if (Math.abs(x) > 32 && Math.abs(x) > Math.abs(y)) {
      move(Math.sign(x));
      swipe.used = true;
    } else if (y < -46) {
      nitro();
      swipe.used = true;
    }
  };
  const handleUp = (event) => {
    if (swipeRef.current && !swipeRef.current.used) {
      move(event.clientX < window.innerWidth / 2 ? -1 : 1);
    }
    swipeRef.current = null;
  };

  // Buttons act when pressed, not when let go. The click that follows is only
  // used when it comes from a keyboard (detail 0).
  const press = (action) => ({
    onPointerDown: action,
    onClick: (event) => event.detail === 0 && action(),
  });

  const playing = screen === "run";
  let result = "respect";
  if (record) result = "respect, a new best";
  else if (best) result = `respect, best ${best}`;
  return (
    <div
      className={`run ${playing ? "is-on" : ""} ${hud.boosting ? "is-boosting" : ""}`}
      role="dialog"
      aria-modal="true"
      aria-label="The Interview Run"
      tabIndex={-1}
      ref={ref}
    >
      {playing ? (
        <div
          className="run-pad"
          onPointerDown={handleDown}
          onPointerMove={handleMove}
          onPointerUp={handleUp}
          onPointerCancel={() => {
            swipeRef.current = null;
          }}
        />
      ) : null}

      {screen !== "ready" ? (
        <div className="run-hud">
          <div className="run-lives" role="img" aria-label={`${hud.lives} of ${MAX_LIVES} cars left`}>
            {Array.from({ length: MAX_LIVES }, (_, i) => (
              <FaCar key={i} className={i < hud.lives ? "" : "is-gone"} />
            ))}
          </div>
          <p className="run-score">
            <span>Respect</span> {hud.score}
          </p>
          <ul className="run-skills" aria-label={`${hud.got.length} of ${SKILLS.length} skills collected`}>
            {SKILLS.map((skill) => (
              <li key={skill} className={hud.got.includes(skill) ? "is-got" : ""}>
                {skill}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <p className={`run-shout ${shout?.good ? "is-good" : ""}`} key={shout?.id} role="status">
        {playing && shout ? shout.text : ""}
      </p>

      {playing ? (
        <div className="run-controls">
          <button type="button" className="run-move" {...press(() => move(-1))} aria-label="Move left">
            <FaArrowLeft aria-hidden="true" />
          </button>
          <button type="button" className="run-nitro" {...press(nitro)} disabled={hud.nitro < 1 || hud.boosting}>
            Nitro <span>{hud.nitro}</span>
          </button>
          <button type="button" className="run-move" {...press(() => move(1))} aria-label="Move right">
            <FaArrowRight aria-hidden="true" />
          </button>
          <button type="button" className="run-pause" onClick={() => pause(true)} aria-label="Pause">
            <FaPause aria-hidden="true" />
          </button>
        </div>
      ) : null}

      {screen === "ready" ? (
        <div className="run-card">
          <h2>The Interview Run</h2>
          <p>
            Collect all {SKILLS.length} skills in Chirag's stack before you wreck three cars. Dodge
            legacy code, scope creep, tech debt and the gators that live in production.
          </p>
          <ul className="run-keys">
            <li>
              <kbd>←</kbd> <kbd>→</kbd> or tap a side to change lanes
            </li>
            <li>
              <kbd>Space</kbd> or swipe up for nitro, which smashes through anything
            </li>
          </ul>
          <div className="run-actions">
            <button type="button" className="btn btn-primary" onClick={start} data-first data-autofocus>
              Start driving
            </button>
            <button type="button" className="btn" onClick={onClose}>
              Back to the site
            </button>
          </div>
          {best ? <p className="run-best">Best score {best}</p> : null}
        </div>
      ) : null}

      {screen === "paused" ? (
        <div className="run-card">
          <h2>Paused</h2>
          <div className="run-actions">
            <button type="button" className="btn btn-primary" onClick={() => pause(false)} data-first>
              Keep driving
            </button>
            <button type="button" className="btn" onClick={onClose}>
              Leave the game
            </button>
          </div>
        </div>
      ) : null}

      {screen === "won" ? (
        <div className="run-card is-won">
          <h2>Mission passed</h2>
          <p>
            You collected all {SKILLS.length} skills. Chirag already has them, so the short way is to
            hire the driver.
          </p>
          <p className="run-result">
            {hud.score} <span>{result}</span>
          </p>
          <div className="run-actions">
            <a className="btn btn-primary" href={`mailto:${EMAIL}`} data-first>
              Hire Chirag
            </a>
            <a className="btn" href="/resume/Chirag_Dhunna.pdf" download onClick={() => unlock("resume")}>
              Download Resume
            </a>
            <button type="button" className="btn" onClick={start}>
              Drive again
            </button>
          </div>
        </div>
      ) : null}

      {screen === "lost" ? (
        <div className="run-card is-lost">
          <h2>Wrecked</h2>
          <p>
            You found {hud.got.length} of {SKILLS.length} skills. This road needs an engineer who has
            driven it before. You happen to be on the right site.
          </p>
          <p className="run-result">
            {hud.score} <span>{result}</span>
          </p>
          <div className="run-actions">
            <button type="button" className="btn btn-primary" onClick={start} data-first>
              Try again
            </button>
            <a className="btn" href={`mailto:${EMAIL}`}>
              Hire Chirag instead
            </a>
          </div>
        </div>
      ) : null}

      {!playing ? (
        <button type="button" className="run-close" onClick={onClose} aria-label="Close the game">
          <AiOutlineClose aria-hidden="true" />
        </button>
      ) : null}
    </div>
  );
}

export default RunGame;
