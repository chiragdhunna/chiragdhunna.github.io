import React from "react";
import { Col, Row } from "react-bootstrap";
import {
  DiJava,
} from "react-icons/di";
import {
  SiCsharp,
  SiFastapi,
  SiNumpy,
  SiPostgresql,
  SiPython,
  SiPytorch,
  SiReact,
  SiRedis,
  SiSpringboot,
} from "react-icons/si";

const ITEMS = [
  { name: "Python", Icon: SiPython },
  { name: "PyTorch", Icon: SiPytorch },
  { name: "NumPy", Icon: SiNumpy },
  { name: "FastAPI", Icon: SiFastapi },
  { name: "Java", Icon: DiJava },
  { name: "Spring Boot", Icon: SiSpringboot },
  { name: "C#", Icon: SiCsharp },
  { name: "PostgreSQL", Icon: SiPostgresql },
  { name: "Redis", Icon: SiRedis },
  { name: "React", Icon: SiReact },
];

function Techstack() {
  return (
    <Row style={{ justifyContent: "center", paddingBottom: "50px" }}>
      {ITEMS.map(({ name, Icon }) => (
        <Col xs={4} md={2} className="tech-icons" key={name} title={name}>
          <Icon role="img" aria-label={name} />
        </Col>
      ))}
    </Row>
  );
}

export default Techstack;
