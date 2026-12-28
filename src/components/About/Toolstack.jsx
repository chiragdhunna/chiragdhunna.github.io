import React from "react";
import { Col, Row } from "react-bootstrap";
import {
  SiAmazonaws,
  SiAzuredevops,
  SiAzurefunctions,
  SiDocker,
  SiGithubactions,
  SiGitlab,
  SiMicrosoftazure,
  SiStreamlit,
  SiVisualstudiocode,
} from "react-icons/si";

const ITEMS = [
  { name: "AWS", Icon: SiAmazonaws },
  { name: "Azure", Icon: SiMicrosoftazure },
  { name: "Azure Functions", Icon: SiAzurefunctions },
  { name: "Docker", Icon: SiDocker },
  { name: "GitHub Actions", Icon: SiGithubactions },
  { name: "Azure DevOps", Icon: SiAzuredevops },
  { name: "GitLab", Icon: SiGitlab },
  { name: "Streamlit", Icon: SiStreamlit },
  { name: "VS Code", Icon: SiVisualstudiocode },
];

function Toolstack() {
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

export default Toolstack;
