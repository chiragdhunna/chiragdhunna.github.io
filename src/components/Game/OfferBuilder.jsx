import React, { useState } from "react";
import { ROLES, TERMS, offerLink } from "./offer";
import { unlock } from "./progress";
import { passMission } from "../Vice/MissionPassed";

function Choice({ legend, name, options, value, onChange }) {
  return (
    <fieldset className="offer-choice">
      <legend>{legend}</legend>
      {options.map((option) => (
        <label key={option}>
          <input
            type="radio"
            name={name}
            value={option}
            checked={value === option}
            onChange={() => onChange(option)}
          />
          <span>{option}</span>
        </label>
      ))}
    </fieldset>
  );
}

/** Writes the first email, so the visitor only has to press send. */
function OfferBuilder() {
  const [role, setRole] = useState(ROLES[0]);
  const [terms, setTerms] = useState(TERMS[0]);
  const [company, setCompany] = useState("");

  return (
    <div className="offer" data-reveal>
      <h3>Make an offer</h3>
      <Choice legend="You need" name="offer-role" options={ROLES} value={role} onChange={setRole} />
      <Choice legend="For" name="offer-terms" options={TERMS} value={terms} onChange={setTerms} />
      <label className="offer-company">
        <span>Company (optional)</span>
        <input
          value={company}
          maxLength={80}
          autoComplete="organization"
          onChange={(event) => setCompany(event.target.value)}
        />
      </label>
      <a
        className="btn btn-primary"
        href={offerLink({ role, terms, company })}
        onClick={() => {
          unlock("offer");
          passMission("Your offer is ready in your email app");
        }}
      >
        Write the email
      </a>
      <p className="offer-note">Opens your email app with a draft. Nothing is sent until you send it.</p>
    </div>
  );
}

export default OfferBuilder;
