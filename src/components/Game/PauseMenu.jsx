import React, { useState } from "react";
import { AiFillStar, AiOutlineClose } from "react-icons/ai";
import {
  FaAward,
  FaBook,
  FaCar,
  FaCheck,
  FaFlagCheckered,
  FaMicrochip,
  FaPause,
  FaPlay,
  FaRocket,
} from "react-icons/fa";
import CityMap from "./CityMap";
import useDialog from "./useDialog";
import { MAP, STOPS, pointAt } from "./city";
import { CREW, FLAMINGOS, TROPHIES, completion, resetProgress, useProgress } from "./progress";
import { STATIONS, playRadio, stopRadio, useRadio } from "./audio";
import { CHEATS } from "./cheats";

const TABS = [
  ["map", "Map"],
  ["progress", "Progress"],
  ["radio", "Radio"],
  ["cheats", "Cheats"],
];
const BLIPS = {
  hero: FaCar,
  about: FaBook,
  stack: FaMicrochip,
  projects: FaRocket,
  certs: FaAward,
  contact: AiFillStar,
};

function MapTab({ at, onTravel, onPlay }) {
  const you = pointAt(at);
  return (
    <div className="map-tab">
      <div className="map-frame">
        <div className="map-canvas">
          <svg viewBox={`0 0 ${MAP.width} ${MAP.height}`} aria-hidden="true" focusable="false">
            <CityMap />
            <g transform={`translate(${you.x} ${you.y})`}>
              <circle r="34" className="map-pulse" />
              <path d="M0 -20 L15 16 L0 7 L-15 16 Z" className="map-you" transform={`rotate(${you.heading})`} />
            </g>
          </svg>
          {STOPS.map(({ id, zone, x, y }) => {
            const Icon = BLIPS[id];
            return (
              <button
                key={id}
                type="button"
                className="blip"
                style={{ left: `${(x / MAP.width) * 100}%`, top: `${(y / MAP.height) * 100}%` }}
                onClick={() => onTravel(id)}
                tabIndex={-1}
                aria-hidden="true"
              >
                <span className="blip-icon">
                  <Icon />
                </span>
                <span className="blip-name">{zone}</span>
              </button>
            );
          })}
        </div>
      </div>
      <ul className="map-list" aria-label="Places">
        {STOPS.map(({ id, zone, note }) => {
          const Icon = BLIPS[id];
          return (
            <li key={id}>
              <button type="button" onClick={() => onTravel(id)}>
                <Icon aria-hidden="true" />
                <span>
                  <strong>{zone}</strong>
                  {note}
                </span>
              </button>
            </li>
          );
        })}
        <li className="needs-scene">
          <button type="button" className="map-play" onClick={onPlay}>
            <FaFlagCheckered aria-hidden="true" />
            <span>
              <strong>The Interview Run</strong>
              Driving game, under a minute
            </span>
          </button>
        </li>
      </ul>
    </div>
  );
}

function ProgressTab({ onPlay }) {
  const progress = useProgress();
  const percent = completion(progress);
  const extra = {
    crew: `${progress.crew.length} of ${CREW.length}`,
    flamingos: `${progress.flamingos.length} of ${FLAMINGOS.length}`,
    run: progress.best ? `Best score ${progress.best}` : null,
  };
  return (
    <div className="progress-tab">
      <div className="progress-head">
        <p className="progress-percent">
          {percent}
          <span>%</span>
        </p>
        <div>
          <p className="progress-title">
            {percent === 100 ? "City complete. Only the offer letter is left." : "City completion"}
          </p>
          <div className="progress-bar" aria-hidden="true">
            <span style={{ width: `${percent}%` }} />
          </div>
        </div>
      </div>
      <ul className="trophies">
        {TROPHIES.map(({ id, name, how }) => {
          const done = progress.trophies.includes(id);
          return (
            <li key={id} className={done ? "is-done" : ""}>
              <span className="trophy-mark" aria-hidden="true">
                {done ? <FaCheck /> : null}
              </span>
              <span>
                <strong>
                  {name}
                  <span className="sr-only">{done ? " (done)" : " (not done yet)"}</span>
                </strong>
                {how}
                {extra[id] ? <em>{extra[id]}</em> : null}
              </span>
            </li>
          );
        })}
      </ul>
      <div className="progress-actions">
        <button type="button" className="btn needs-scene" onClick={onPlay}>
          Play the Interview Run
        </button>
        {progress.trophies.length ? (
          <button type="button" className="btn" onClick={resetProgress}>
            Start over
          </button>
        ) : null}
      </div>
    </div>
  );
}

function RadioTab() {
  const radio = useRadio();
  return (
    <div className="radio-tab">
      <ul>
        {STATIONS.map(({ id, name, style, bpm }) => {
          const live = radio.on && radio.station === id;
          return (
            <li key={id}>
              <button
                type="button"
                className={`station ${live ? "is-live" : ""}`}
                aria-pressed={live}
                onClick={() => (live ? stopRadio() : playRadio(id))}
              >
                <span className="station-button" aria-hidden="true">
                  {live ? <FaPause /> : <FaPlay />}
                </span>
                <span>
                  <strong>{name}</strong>
                  {style}
                </span>
                <span className="station-wave" aria-hidden="true" style={{ "--beat": `${60 / bpm}s` }}>
                  {[0, 1, 2, 3, 4].map((bar) => (
                    <i key={bar} style={{ "--i": bar }} />
                  ))}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <p className="menu-note">
        Every note is generated by your browser as it plays. Sound effects follow the radio.
      </p>
    </div>
  );
}

function CheatsTab({ onCheat }) {
  const [code, setCode] = useState("");
  const [answer, setAnswer] = useState("");
  const submit = (event) => {
    event.preventDefault();
    if (!onCheat(code)) setAnswer(`"${code.trim()}" is not a cheat code. Try one from the list.`);
  };
  return (
    <div className="cheats-tab">
      <form onSubmit={submit}>
        <label htmlFor="cheat-code">Cheat code</label>
        <div className="cheat-row">
          <input
            id="cheat-code"
            value={code}
            maxLength={20}
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck="false"
            onChange={(event) => {
              setCode(event.target.value);
              setAnswer("");
            }}
          />
          <button type="submit" className="btn btn-primary" disabled={!code.trim()}>
            Enter
          </button>
        </div>
        <p className="cheat-answer" role="status">
          {answer}
        </p>
      </form>
      <ul className="cheat-list">
        {CHEATS.map(({ code: cheat, name }) => (
          <li key={cheat}>
            <button type="button" onClick={() => onCheat(cheat)}>
              <kbd>{cheat}</kbd>
              {name}
            </button>
          </li>
        ))}
      </ul>
      <p className="menu-note">With a keyboard, just type a code anywhere on the page.</p>
    </div>
  );
}

function PauseMenu({ at, tab: firstTab = "map", onClose, onTravel, onPlay, onCheat }) {
  const [tab, setTab] = useState(firstTab);
  const ref = useDialog(onClose);

  const handleKey = (event) => {
    const move = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!move) return;
    event.preventDefault();
    const index = TABS.findIndex(([id]) => id === tab);
    const [next] = TABS[(index + move + TABS.length) % TABS.length];
    setTab(next);
    ref.current.querySelector(`#menu-${next}`).focus();
  };

  return (
    <div className="menu" role="dialog" aria-modal="true" aria-label="Game menu" tabIndex={-1} ref={ref}>
      <div className="menu-inner">
        <header className="menu-head">
          <p className="menu-title">Chirag City</p>
          <button type="button" className="menu-close" onClick={onClose}>
            <span>Resume</span> <AiOutlineClose aria-hidden="true" />
          </button>
        </header>
        <div className="menu-tabs" role="tablist" aria-label="Menu" onKeyDown={handleKey}>
          {TABS.map(([id, label]) => (
            <button
              key={id}
              id={`menu-${id}`}
              type="button"
              role="tab"
              aria-selected={tab === id}
              aria-controls="menu-panel"
              tabIndex={tab === id ? 0 : -1}
              data-autofocus={id === firstTab ? "" : undefined}
              onClick={() => setTab(id)}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="menu-panel" id="menu-panel" role="tabpanel" aria-labelledby={`menu-${tab}`} key={tab}>
          {tab === "map" ? <MapTab at={at} onTravel={onTravel} onPlay={onPlay} /> : null}
          {tab === "progress" ? <ProgressTab onPlay={onPlay} /> : null}
          {tab === "radio" ? <RadioTab /> : null}
          {tab === "cheats" ? <CheatsTab onCheat={onCheat} /> : null}
        </div>
      </div>
    </div>
  );
}

export default PauseMenu;
