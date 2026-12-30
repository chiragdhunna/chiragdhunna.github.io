import React, { useEffect, useRef } from "react";
import CityMap from "./CityMap";
import { STOPS, pointAt, progressAt } from "./city";

/** Round map in the corner. It turns with the road and opens the big one. */
function Radar({ percent, onOpen }) {
  const cityRef = useRef(null);

  useEffect(() => {
    let frame = 0;
    const draw = () => {
      frame = 0;
      const middle = window.innerHeight * 0.5;
      const tops = STOPS.map(({ id }) => document.getElementById(id)?.getBoundingClientRect().top ?? 0);
      const { x, y, heading } = pointAt(progressAt(middle, [tops[0] + middle, ...tops.slice(1)]));
      cityRef.current?.setAttribute(
        "transform",
        `rotate(${(-heading).toFixed(1)}) scale(0.42) translate(${(-x).toFixed(1)} ${(-y).toFixed(1)})`,
      );
    };
    const wake = () => {
      if (!frame) frame = window.requestAnimationFrame(draw);
    };
    wake();
    window.addEventListener("scroll", wake, { passive: true });
    window.addEventListener("resize", wake);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", wake);
      window.removeEventListener("resize", wake);
    };
  }, []);

  return (
    <button
      type="button"
      className="radar"
      onClick={onOpen}
      aria-label={`Open the city map. ${percent}% complete`}
      title="Open the map (Esc)"
    >
      <svg viewBox="-50 -50 100 100" aria-hidden="true" focusable="false">
        <clipPath id="radar-face">
          <circle r="42" />
        </clipPath>
        <g clipPath="url(#radar-face)">
          <g ref={cityRef}>
            <CityMap />
            {STOPS.map(({ id, x, y }) => (
              <circle key={id} cx={x} cy={y} r="15" className="radar-stop" />
            ))}
          </g>
          <path d="M0 -10 L8 9 L0 4 L-8 9 Z" className="radar-you" />
        </g>
        <circle r="45.5" className="radar-track" />
        <circle
          r="45.5"
          className="radar-done"
          pathLength="100"
          strokeDasharray={`${percent} 100`}
          transform="rotate(-90)"
        />
      </svg>
    </button>
  );
}

export default Radar;
