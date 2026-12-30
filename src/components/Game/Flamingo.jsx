import React from "react";
import { FLAMINGOS, findFlamingo, useProgress } from "./progress";
import { playEffect } from "./audio";

/** One of the plastic flamingos hidden on the page. */
function Flamingo({ id, at = "80%" }) {
  const { flamingos } = useProgress();
  const found = flamingos.includes(id);
  return (
    <div className="flamingo-spot" style={{ "--at": at }}>
      <button
        type="button"
        className={`flamingo ${found ? "is-found" : ""}`}
        aria-label={found ? "Flamingo, already found" : "A hidden flamingo"}
        title={found ? `${flamingos.length} of ${FLAMINGOS.length} flamingos` : undefined}
        aria-disabled={found}
        onClick={() => {
          if (found) return;
          playEffect("pickup");
          findFlamingo(id);
        }}
      >
        <svg viewBox="0 0 48 64" aria-hidden="true" focusable="false">
          <path d="M25 40 V63 M31 40 V63" stroke="#8a4a5e" strokeWidth="2" />
          <path d="M14 34 Q12 24 26 25 Q40 25 46 34 Q38 44 26 43 Q15 42 14 34 Z" fill="#ff5ba3" />
          <path d="M24 29 Q36 28 43 35 Q34 40 26 37 Z" fill="#ff9ac6" />
          <path d="M17 33 Q8 26 13 18 Q19 10 13 6 Q7 3 6 10" stroke="#ff5ba3" strokeWidth="5" fill="none" strokeLinecap="round" />
          <path d="M6 9 L1 15 L7 14 Z" fill="#2a1038" />
          <circle cx="9.5" cy="7.5" r="1.2" fill="#2a1038" />
        </svg>
        {found ? (
          <span className="flamingo-count" aria-hidden="true">
            {flamingos.length}/{FLAMINGOS.length}
          </span>
        ) : null}
      </button>
    </div>
  );
}

export default Flamingo;
