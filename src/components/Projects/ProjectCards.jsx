import React, { useEffect, useRef, useState } from "react";
import Card from "react-bootstrap/Card";
import Button from "react-bootstrap/Button";
import { CgWebsite } from "react-icons/cg";
import { BsGithub } from "react-icons/bs";

function ProjectCards(props) {
  const textRef = useRef(null);
  const [expanded, setExpanded] = useState(false);
  const [isLong, setIsLong] = useState(false);

  useEffect(() => {
    if (expanded) return undefined;
    const measure = () => {
      const text = textRef.current;
      setIsLong(text.scrollHeight > text.clientHeight + 2);
    };
    measure();
    // The web font can change where lines wrap after the first measurement.
    document.fonts?.ready.then(() => textRef.current && measure());
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [expanded, props.description]);

  return (
    <Card className="project-card-view">
      <div
        className="card-img-container"
        style={{
          width: "100%",
          height: "300px",
          padding: "1rem",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "transparent",
          borderTopLeftRadius: "inherit",
          borderTopRightRadius: "inherit",
        }}
      >
        <Card.Img
          variant="top"
          src={props.imgPath}
          alt="card-img"
          style={{
            width: "100%",
            height: "100%",
            objectFit: "contain",
          }}
        />
      </div>
      <Card.Body className="d-flex flex-column">
        <Card.Title>{props.title}</Card.Title>
        <Card.Text
          ref={textRef}
          className={`project-text${expanded ? " is-expanded" : ""}`}
        >
          {props.description}
        </Card.Text>
        {/* Kept but invisible for short texts, so every card has one height. */}
        <button
          type="button"
          className="project-more"
          style={{ visibility: isLong ? "visible" : "hidden" }}
          onClick={() => setExpanded(!expanded)}
          aria-expanded={expanded}
          aria-label={`${expanded ? "Show less" : "Show more"} about ${props.title}`}
        >
          {expanded ? "Show less" : "Show more"}
        </button>
        <div className="d-flex gap-2 mt-auto">
          <Button variant="primary" href={props.ghLink} target="_blank">
            <BsGithub /> &nbsp;
            {props.isBlog ? "Blog" : "GitHub"}
          </Button>

          {!props.isBlog && props.demoLink && (
            <Button variant="primary" href={props.demoLink} target="_blank">
              <CgWebsite /> &nbsp;
              {"Demo"}
            </Button>
          )}
        </div>
      </Card.Body>
    </Card>
  );
}

export default ProjectCards;
