import React, { useEffect, useRef, useState } from "react";
import "./Intro.css";

const WORD = "CHIRAG";
const STEM = 2; // the "I": a solid bar, so the zoom ends in open view

/** The city seen through the name, which then rushes past the viewer. */
function Intro({ play }) {
  const textRef = useRef(null);
  const [done, setDone] = useState(
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );

  useEffect(() => {
    const text = textRef.current;
    if (!play || done || !text) return undefined;
    if (!text.animate) {
      setDone(true);
      return undefined;
    }
    const box = text.getExtentOfChar(STEM);
    text.style.transformOrigin = `${box.x + box.width / 2}px ${box.y + box.height / 2}px`;
    const zoom = text.animate(
      [{ transform: "scale(1)" }, { transform: "scale(1.06)", offset: 0.35 }, { transform: "scale(110)" }],
      { duration: 1500, easing: "cubic-bezier(0.75, 0, 0.9, 0.5)", fill: "forwards" },
    );
    zoom.onfinish = () => setDone(true);
    return () => zoom.cancel();
  }, [play, done]);

  if (done) return null;
  return (
    <svg className="intro" aria-hidden="true" onClick={() => setDone(true)}>
      <mask id="intro-mask">
        <rect width="100%" height="100%" fill="#fff" />
        <text ref={textRef} x="50%" y="50%" textAnchor="middle" dominantBaseline="central">
          {WORD}
        </text>
      </mask>
      <rect className="intro-cover" width="100%" height="100%" mask="url(#intro-mask)" />
    </svg>
  );
}

export default Intro;
