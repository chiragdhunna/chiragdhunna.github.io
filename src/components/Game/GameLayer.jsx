import React, { useCallback, useEffect, useRef, useState } from "react";
import { FaTrophy, FaVolumeMute, FaVolumeUp } from "react-icons/fa";
import { EFFECT_EVENT, NITRO_EVENT } from "../Vice/ViceScene";
import { passMission } from "../Vice/MissionPassed";
import { THEME_EVENT } from "../../utils/theme";
import PauseMenu from "./PauseMenu";
import Radar from "./Radar";
import RunGame from "./RunGame";
import { STATIONS, playEffect, playRadio, stopRadio, useRadio } from "./audio";
import { findCheat, typeCheat } from "./cheats";
import { STOPS } from "./city";
import { TROPHY_EVENT, completion, unlock, useProgress } from "./progress";
import "./Game.css";

const PLAY_EVENT = "game:play";
const TOAST_MS = 3800;
const CHEAT_EFFECTS = { HIREME: "fireworks", WANTED: "wanted", FLAMINGO: "flock", GATOR: "gator" };

export const playRun = () => window.dispatchEvent(new Event(PLAY_EVENT));
const effect = (name) => window.dispatchEvent(new CustomEvent(EFFECT_EVENT, { detail: name }));

/** Everything that turns the page into a game: radar, menu, radio, trophies and cheats. */
function GameLayer({ activeSection }) {
  const [view, setView] = useState(null); // null, "menu" or "run"
  const [toasts, setToasts] = useState([]);
  const progress = useProgress();
  const radio = useRadio();
  const viewRef = useRef(view);
  viewRef.current = view;
  const percent = completion(progress);
  const station = STATIONS.find(({ id }) => id === radio.station);

  const enterCheat = useCallback((text) => {
    const cheat = findCheat(text);
    if (!cheat) return false;
    setView(null);
    if (CHEAT_EFFECTS[cheat.code]) effect(CHEAT_EFFECTS[cheat.code]);
    else window.dispatchEvent(new Event(NITRO_EVENT));
    setToasts((list) => [
      ...list,
      { key: `cheat-${Date.now()}`, title: "Cheat activated", text: cheat.name },
    ]);
    unlock("cheat");
    return true;
  }, []);

  // Reaching a section counts once the visitor stays there for a moment.
  useEffect(() => {
    if (activeSection === "hero") return undefined;
    const timer = window.setTimeout(() => unlock(activeSection), 900);
    return () => window.clearTimeout(timer);
  }, [activeSection]);

  useEffect(() => {
    if (radio.on) unlock("radio");
  }, [radio.on]);
  useEffect(() => stopRadio, []);

  useEffect(() => {
    let buffer = "";
    const handleKey = (event) => {
      if (viewRef.current || event.ctrlKey || event.metaKey || event.altKey) return;
      const { target } = event;
      if (target instanceof Element && target.closest("input, textarea, select, [contenteditable]")) return;
      if (event.key === "Escape") {
        // Escape belongs to the chat, a dialog or an open dropdown first.
        if (document.querySelector('.is-open, [aria-modal="true"], [aria-expanded="true"]')) return;
        // Or the menu, which opens at once, would see this press and close.
        event.stopPropagation();
        setView("menu");
        return;
      }
      const typed = typeCheat(buffer, event.key);
      buffer = typed.buffer;
      if (typed.cheat) enterCheat(typed.cheat.code);
    };
    const handleTrophy = (event) => {
      const { id, name, percent: done } = event.detail;
      playEffect("trophy");
      setToasts((list) => [
        ...list,
        { key: `${id}-${Date.now()}`, title: "Trophy unlocked", text: name, percent: done },
      ]);
      if (done === 100) {
        passMission("You finished the city. Now hire the driver");
        effect("fireworks");
      } else if (id === "flamingos") effect("flock");
    };
    const handleNitro = () => {
      playEffect("nitro");
      unlock("nitro");
    };
    const handleTheme = () => unlock("daynight");
    const handlePlay = () => setView("run");
    const listeners = [
      [TROPHY_EVENT, handleTrophy],
      [NITRO_EVENT, handleNitro],
      [THEME_EVENT, handleTheme],
      [PLAY_EVENT, handlePlay],
    ];
    listeners.forEach(([type, handler]) => window.addEventListener(type, handler));
    // Runs before the page's own handlers, while whatever Escape is about to
    // close is still open.
    window.addEventListener("keydown", handleKey, true);
    return () => {
      listeners.forEach(([type, handler]) => window.removeEventListener(type, handler));
      window.removeEventListener("keydown", handleKey, true);
    };
  }, [enterCheat]);

  // One message at a time
  const toast = toasts[0];
  useEffect(() => {
    if (!toast) return undefined;
    const timer = window.setTimeout(() => setToasts((list) => list.slice(1)), TOAST_MS);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const travel = (id) => {
    setView(null);
    playEffect("nitro");
    // The menu gives the page back its scrollbar first.
    window.setTimeout(() => {
      document.getElementById(id)?.scrollIntoView({ block: "start" });
    }, 0);
  };

  return (
    <>
      <div className="hud-corner">
        <Radar percent={percent} onOpen={() => setView("menu")} />
        <button
          type="button"
          className={`radio-button ${radio.on ? "is-on" : ""}`}
          aria-pressed={radio.on}
          aria-label={radio.on ? `Turn off the radio, ${station.name}` : "Turn on the radio"}
          title={radio.on ? station.name : "Turn on the radio"}
          onClick={() => (radio.on ? stopRadio() : playRadio())}
        >
          {radio.on ? <FaVolumeUp aria-hidden="true" /> : <FaVolumeMute aria-hidden="true" />}
        </button>
      </div>

      <div className="toasts" role="status">
        {toast ? (
          <div className="toast-card" key={toast.key}>
            <FaTrophy aria-hidden="true" />
            <div>
              <p className="toast-title">{toast.title}</p>
              <p className="toast-text">{toast.text}</p>
              {toast.percent !== undefined ? (
                <div className="toast-bar">
                  <span style={{ width: `${toast.percent}%` }} />
                  <em>{toast.percent}%</em>
                </div>
              ) : null}
            </div>
          </div>
        ) : null}
      </div>

      {view === "menu" ? (
        <PauseMenu
          at={Math.max(0, STOPS.findIndex(({ id }) => id === activeSection))}
          onClose={() => setView(null)}
          onTravel={travel}
          onPlay={() => setView("run")}
          onCheat={enterCheat}
        />
      ) : null}
      {view === "run" ? <RunGame onClose={() => setView(null)} /> : null}
    </>
  );
}

export default GameLayer;
