import React, { useEffect, useState } from "react";
import "./MissionPassed.css";

const MISSION_EVENT = "vice:mission";

export function passMission(note) {
  window.dispatchEvent(new CustomEvent(MISSION_EVENT, { detail: note }));
}

function MissionPassed() {
  const [mission, setMission] = useState(null);

  useEffect(() => {
    let timer;
    const show = (event) => {
      window.clearTimeout(timer);
      setMission({ note: event.detail, id: Date.now() });
      timer = window.setTimeout(() => setMission(null), 3600);
    };
    window.addEventListener(MISSION_EVENT, show);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener(MISSION_EVENT, show);
    };
  }, []);

  return (
    <div className="mission" role="status">
      {mission ? (
        <div className="mission-band" key={mission.id}>
          <p className="mission-title">Mission passed</p>
          <p className="mission-note">{mission.note}</p>
          <p className="mission-reward">Respect +</p>
        </div>
      ) : null}
    </div>
  );
}

export default MissionPassed;
