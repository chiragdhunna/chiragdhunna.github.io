import React from "react";
import { AiOutlineClose } from "react-icons/ai";
import { FaArrowLeft, FaArrowRight } from "react-icons/fa";
import { ASK_EVENT } from "../Chat/ChatWidget";
import useDialog from "./useDialog";

/** The whole story of one project. The cards only have room for three lines. */
function MissionBriefing({ project, position, total, onMove, onClose }) {
  const ref = useDialog(onClose);
  const ask = () => {
    onClose();
    window.dispatchEvent(
      new CustomEvent(ASK_EVENT, { detail: `Tell me about the ${project.name} project.`.slice(0, 300) }),
    );
  };

  return (
    <div className="brief-back" onClick={(event) => event.target === event.currentTarget && onClose()}>
      <div className="brief" role="dialog" aria-modal="true" aria-labelledby="brief-name" tabIndex={-1} ref={ref}>
        <button type="button" className="menu-close brief-close" onClick={onClose} aria-label="Close the briefing" data-autofocus>
          <AiOutlineClose aria-hidden="true" />
        </button>
        <div className="brief-media" key={project.slug || project.name}>
          {project.imageUrl ? <img src={project.imageUrl} alt="" /> : null}
        </div>
        <div className="brief-body">
          <p className="brief-count" aria-live="polite">
            Mission {position + 1} of {total}
          </p>
          <h3 id="brief-name">{project.name}</h3>
          <p className="brief-text">{project.description}</p>
          <div className="card-tags">
            {(project.categories || []).map((tag) => (
              <span className="card-tag" key={tag}>
                {tag}
              </span>
            ))}
          </div>
          <div className="brief-actions">
            {project.demoLink ? (
              <a className="btn btn-primary" href={project.demoLink} target="_blank" rel="noreferrer">
                Open the demo
              </a>
            ) : null}
            {project.ghLink ? (
              <a className="btn" href={project.ghLink} target="_blank" rel="noreferrer">
                Read the code
              </a>
            ) : null}
            <button type="button" className="btn" onClick={ask}>
              Ask the AI about it
            </button>
          </div>
        </div>
        {total > 1 ? (
          <div className="brief-nav">
            <button type="button" onClick={() => onMove(-1)} aria-label="Previous mission">
              <FaArrowLeft aria-hidden="true" />
            </button>
            <button type="button" onClick={() => onMove(1)} aria-label="Next mission">
              <FaArrowRight aria-hidden="true" />
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}

export default MissionBriefing;
