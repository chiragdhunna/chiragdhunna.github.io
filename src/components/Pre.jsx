import React, { useState } from "react";
import Character from "./Game/Character";

const TIPS = [
  "Press Esc for the city map.",
  "Five flamingos are hidden on this page.",
  "Every radio station is composed live in your browser.",
  "Gators live in production. Nitro helps.",
  "There are cheat codes. One of them is an instruction.",
];

function Pre({ load }) {
  const [tip] = useState(() => TIPS[Math.floor(Math.random() * TIPS.length)]);
  if (!load) return <div id="preloader-none"></div>;
  return (
    <div id="preloader">
      <div className="pre-art" aria-hidden="true">
        <span>
          <Character who="cloud" />
        </span>
        <span>
          <Character who="engineer" />
        </span>
        <span>
          <Character who="explorer" />
        </span>
      </div>
      <div className="pre-text">
        <p className="pre-name">Chirag Dhunna</p>
        <p>{tip}</p>
        <div className="pre-bar" />
      </div>
    </div>
  );
}

export default Pre;
