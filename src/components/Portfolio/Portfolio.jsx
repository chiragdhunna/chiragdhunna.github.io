import React, { useEffect, useMemo, useRef, useState } from "react";
import ViceScene, { NITRO_EVENT } from "../Vice/ViceScene";
import ScrollHud from "../Vice/ScrollHud";
import { ROUTE } from "../Vice/route";
import Intro from "../Vice/Intro";
import MissionPassed, { passMission } from "../Vice/MissionPassed";
import ThemeToggle from "../Theme/ThemeToggle";
import GameLayer, { playRun } from "../Game/GameLayer";
import CharacterSwitch from "../Game/CharacterSwitch";
import Flamingo from "../Game/Flamingo";
import MissionBriefing from "../Game/MissionBriefing";
import OfferBuilder from "../Game/OfferBuilder";
import { unlock } from "../Game/progress";
import "./Portfolio.css";
import CategoryFilterDropdown from "../common/CategoryFilterDropdown";
import {
  categoryMatches,
  filterItemsByCategory,
  getAvailableCategories,
  getItemCount,
} from "../../utils/categories";
import {
  countCerts,
  filterCerts,
  getPublicIssuers,
  issuerMatches,
  normalizeIssuer,
} from "../../utils/issuers";
import {
  AiFillGithub,
  AiFillInstagram,
  AiFillStar,
  AiOutlineTwitter,
} from "react-icons/ai";
import { FaLinkedinIn } from "react-icons/fa";

const FIRST_PROJECTS = 9;
const FILTERS = ["All", "AI", "LLM", "Agentic AI", "MLOps", "Backend"];

const techGroups = [
  {
    title: "AI & LLMs",
    items: [
      "Agentic AI",
      "RAG",
      "LangGraph",
      "Tool Calling",
      "MCP",
      "Prompt Engineering",
      "Structured Outputs",
      "Embeddings",
      "LLM Evaluation",
      "Gemini",
      "Ollama",
      "OpenAI-compatible APIs",
      "Whisper",
    ],
  },
  {
    title: "Machine Learning & MLOps",
    items: [
      "PyTorch",
      "NumPy",
      "MLOps",
      "LoRA",
      "A/B Testing",
      "Drift Detection",
      "Feature Stores",
    ],
  },
  {
    title: "Cloud & DevOps",
    items: [
      "AWS",
      "Azure",
      "Azure Functions",
      "CloudWatch",
      "Docker",
      "CI/CD",
      "GitHub Actions",
      "Azure DevOps",
      "GitLab",
    ],
  },
  {
    title: "Languages",
    items: [
      "Python",
      "Java",
      "SQL",
      "JavaScript",
      "C#",
      "C++",
    ],
  },
  {
    title: "Backend & Data",
    items: [
      "FastAPI",
      "Spring Boot",
      "Node.js",
      "REST APIs",
      "Microservices",
      "OAuth2",
      "Apache Kafka",
      "PostgreSQL",
      "SQL Server",
      "MongoDB",
      "Redis",
      "Streamlit",
      "React",
    ],
  },
];

const typewriterStrings = [
  "AI Agents & RAG Systems",
  "LLM Workflows",
  "Conversational AI",
  "Cloud-Native Backends",
  "MLOps Tools",
  "AWS + Azure Solutions",
];

const contributorColors = [
  "var(--heat-0)",
  "var(--heat-1)",
  "var(--heat-2)",
  "var(--heat-3)",
  "var(--heat-4)",
];

const NAME = ["Chirag", "Dhunna"];

const STATS = [
  ["10,000+", "concurrent users"],
  ["99.9%", "uptime systems"],
  ["50%", "faster releases"],
  ["1,000+", "live viewers"],
];

const FALLBACK_PROJECTS = [
  {
    slug: "chat-go",
    categories: ["Web", "Full Stack"],
    imageUrl: "/assets/projects/chat-go-logo.jpeg",
    name: "Chat Go",
    description:
      "Chat GO is a modern and feature-rich real-time chat application built with React Vite and Node.js.",
    ghLink: "https://github.com/chiragdhunna/chat_go",
    demoLink: "https://chatgo.chiragdhunna.com/",
  },
  {
    slug: "chat-go-backend",
    categories: ["Backend"],
    imageUrl: "/assets/projects/chat-go-backend.png",
    name: "Chat Go Backend",
    description:
      "Chat GO Backend is a real-time messaging API using Node.js, supporting authentication, WebSocket messaging, and media uploads.",
    ghLink: "https://github.com/chiragdhunna/chat_go_backend",
    demoLink: "https://chat-go-backend.onrender.com/api/v1/docs/",
  },
  {
    slug: "booking-calendar",
    categories: ["Mobile"],
    imageUrl: "/assets/projects/booking-calendar.png",
    name: "Booking Calendar",
    description:
      "The Booking Calendar is a versatile and customizable online booking solution built for Flutter apps.",
    ghLink: "https://github.com/radikris/booking_calendar",
    demoLink: "https://pub.dev/packages/booking_calendar",
  },
  {
    slug: "montra",
    categories: ["Mobile", "Full Stack"],
    imageUrl: "/assets/projects/montra.png",
    name: "Montra",
    description:
      "Montra is a smart financial manager app built with Flutter, helping users track expenses, income, budgets, and financial goals with an intuitive UI and interactive charts.",
    ghLink: "https://github.com/chiragdhunna/montra",
    demoLink: "https://github.com/chiragdhunna/montra/releases/",
  },
  {
    slug: "montra-backend",
    categories: ["Backend"],
    imageUrl: "/assets/projects/montra-backend.png",
    name: "Montra Backend",
    description:
      "Montra Backend is a powerful financial management API built with Node.js and PostgreSQL, supporting secure authentication, transaction tracking, budgeting, and data exports.",
    ghLink: "https://github.com/chiragdhunna/montra_backend",
    demoLink: "https://montra-backend-b45c.onrender.com/api/v1/docs/s",
  },
  {
    slug: "uber-eats-clone",
    categories: ["Mobile"],
    imageUrl: "/assets/projects/uber-eats-clone.png",
    name: "Uber Eats Clone",
    description:
      "The Uber Eats clone is a robust food delivery app built with React Native.",
    ghLink: "https://github.com/chiragdhunna/Uber_Eats_Clone",
    demoLink: "https://github.com/chiragdhunna/uber_eats_clone/releases/",
  },
  {
    slug: "music-mix",
    categories: ["Mobile"],
    imageUrl: "/assets/projects/music-mix.jpeg",
    name: "Music Mix",
    description:
      "Music Mix is a dynamic and feature-rich music player app crafted for Android devices.",
    ghLink: "https://github.com/chiragdhunna/Music_Mix",
    demoLink: null,
  },
  {
    slug: "gpt-jr",
    categories: ["Mobile"],
    imageUrl: "/assets/projects/gpt-jr.png",
    name: "GPT Jr",
    description:
      "GPT Jr is a Flutter app integrating ChatGPT and DALL·E APIs, enabling voice-based conversations and AI-generated images for an interactive experience.",
    ghLink: "https://github.com/chiragdhunna/GPT-Jr",
    demoLink: "https://github.com/chiragdhunna/gpt_jr/releases/",
  },
  {
    slug: "linkedin-post-generator",
    categories: ["Web", "Backend"],
    imageUrl: "/assets/projects/linkedin-post-generator.png",
    name: "LinkedIn Post Generator",
    description:
      "Automates daily LinkedIn posts using Ollama for content generation and GitHub Actions for scheduling, publishing, and archiving.",
    ghLink: "https://github.com/chiragdhunna/linkedin_post_generator",
    demoLink: null,
  },
  {
    slug: "portfolio-admin-panel",
    categories: ["Web", "Full Stack"],
    imageUrl: "/assets/projects/portfolio-admin-panel.png",
    name: "Portfolio Admin Panel!!",
    description:
      "A private CMS dashboard for managing portfolio projects and certifications directly from the codebase.",
    ghLink: "https://github.com/chiragdhunna/chiragdhunna.github.io",
    demoLink: "https://chiragdhunna.github.io/admin",
  },
];

const projectsDataUrl = `${import.meta.env.BASE_URL}data/projects.json`;
const certsDataUrl = `${import.meta.env.BASE_URL}data/certs.json`;

/** Types the phrases one by one. On its own, so a letter does not redraw the page. */
function Typewriter({ still }) {
  const [text, setText] = useState("");

  useEffect(() => {
    if (still) {
      setText(typewriterStrings[0]);
      return undefined;
    }

    let stringIndex = 0;
    let charIndex = 0;
    let deleting = false;
    let timeoutId;

    const tick = () => {
      const current = typewriterStrings[stringIndex];
      charIndex = deleting ? charIndex - 1 : charIndex + 1;
      setText(current.slice(0, charIndex));

      let delay = deleting ? 40 : 80;
      if (!deleting && charIndex === current.length) {
        deleting = true;
        delay = 1800;
      } else if (deleting && charIndex === 0) {
        deleting = false;
        stringIndex = (stringIndex + 1) % typewriterStrings.length;
        delay = 180;
      }

      timeoutId = window.setTimeout(tick, delay);
    };

    tick();
    return () => window.clearTimeout(timeoutId);
  }, [still]);

  return <span>{text}</span>;
}

function Portfolio() {
  const pageRef = useRef(null);
  const [projects, setProjects] = useState([]);
  const [certs, setCerts] = useState([]);
  const [selectedFilter, setSelectedFilter] = useState("All");
  const [selectedCertFilter, setSelectedCertFilter] = useState("All");
  const [selectedCertIssuer, setSelectedCertIssuer] = useState("All");
  const [activeSection, setActiveSection] = useState("hero");
  const [contributions, setContributions] = useState([]);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [live, setLive] = useState(false);
  const [showAllProjects, setShowAllProjects] = useState(false);
  const [briefing, setBriefing] = useState(null); // position in the filtered list

  // Start the opening once the loading screen is gone, so nobody misses it.
  useEffect(() => {
    const check = () => {
      if (document.getElementById("preloader")) return;
      window.clearInterval(timer);
      setLive(true);
    };
    const timer = window.setInterval(check, 60);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updatePreference = () => setPrefersReducedMotion(mediaQuery.matches);
    updatePreference();
    mediaQuery.addEventListener("change", updatePreference);
    return () => mediaQuery.removeEventListener("change", updatePreference);
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadData() {
      try {
        const [projectsResponse, certsResponse] = await Promise.all([
          fetch(projectsDataUrl),
          fetch(certsDataUrl),
        ]);
        const projectData = projectsResponse.ok
          ? await projectsResponse.json()
          : FALLBACK_PROJECTS;
        const certData = certsResponse.ok ? await certsResponse.json() : [];
        if (!cancelled) {
          setProjects(
            Array.isArray(projectData) ? projectData : FALLBACK_PROJECTS,
          );
          setCerts(Array.isArray(certData) ? certData : []);
        }
      } catch {
        if (!cancelled) {
          setProjects(FALLBACK_PROJECTS);
          setCerts([]);
        }
      }
    }

    loadData();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadContributions() {
      try {
        const response = await fetch(
          "https://github-contributions-api.jogruber.de/v4/chiragdhunna?y=last",
        );
        if (!response.ok) throw new Error("Contribution fetch failed");
        const data = await response.json();
        const list = Array.isArray(data.contributions)
          ? data.contributions
          : [];
        if (!cancelled) setContributions(list.slice(-364));
      } catch {
        if (!cancelled) setContributions([]);
      }
    }

    loadContributions();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const root = pageRef.current;
    if (!root) return undefined;

    const sections = Array.from(root.querySelectorAll("section[id]"));
    // The section crossing the middle of the screen is the active one,
    // however tall it is.
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setActiveSection(entry.target.id);
        });
      },
      { rootMargin: "-50% 0px -49% 0px" },
    );

    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const root = pageRef.current;
    if (!root) return undefined;

    const nodes = Array.from(root.querySelectorAll("[data-reveal]"));

    if (prefersReducedMotion) {
      nodes.forEach((node) => node.classList.add("revealed"));
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("revealed");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1, rootMargin: "0px 0px -60px 0px" },
    );

    nodes.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, [
    prefersReducedMotion,
    projects,
    certs,
    contributions,
    selectedFilter,
    selectedCertFilter,
    selectedCertIssuer,
    showAllProjects,
  ]);
  // [prefersReducedMotion, projects, certs, contributions, selectedFilter, selectedCertFilter]

  const defaultProjectCategories = useMemo(
    () => FILTERS.filter((f) => f !== "All"),
    [],
  );
  const availableCategories = useMemo(
    () => getAvailableCategories(projects, defaultProjectCategories),
    [projects, defaultProjectCategories],
  );

  useEffect(() => {
    if (categoryMatches(selectedFilter, "All")) return;
    const exists = availableCategories.some((category) =>
      categoryMatches(category, selectedFilter),
    );
    if (!exists) {
      setSelectedFilter("All");
    }
  }, [availableCategories, selectedFilter]);

  const getProjectCount = (category) => getItemCount(projects, category);

  const filteredProjects = useMemo(
    () => filterItemsByCategory(projects, selectedFilter),
    [projects, selectedFilter],
  );

  const shownProjects = showAllProjects
    ? filteredProjects
    : filteredProjects.slice(0, FIRST_PROJECTS);

  const chooseProjectFilter = (filter) => {
    setSelectedFilter(filter);
    setShowAllProjects(false);
  };

  const openBriefing = (index) => {
    setBriefing(index);
    unlock("briefing");
  };

  // Cards lean towards the cursor.
  const tiltCard = (event) => {
    const card = event.target.closest?.(".project-card");
    if (!card || event.pointerType === "touch" || prefersReducedMotion) return;
    const box = card.getBoundingClientRect();
    const x = (event.clientX - box.left) / box.width - 0.5;
    const y = (event.clientY - box.top) / box.height - 0.5;
    card.style.setProperty("--tilt-x", `${(-y * 9).toFixed(2)}deg`);
    card.style.setProperty("--tilt-y", `${(x * 11).toFixed(2)}deg`);
  };

  const certCategories = useMemo(() => getAvailableCategories(certs), [certs]);
  const certIssuers = useMemo(() => getPublicIssuers(certs), [certs]);
  const showIssuerFilter = certIssuers.length >= 2;
  const showCertFilterBar = certCategories.length > 0 || showIssuerFilter;

  useEffect(() => {
    if (categoryMatches(selectedCertFilter, "All")) return;
    const exists = certCategories.some((category) =>
      categoryMatches(category, selectedCertFilter),
    );
    if (!exists) {
      setSelectedCertFilter("All");
    }
  }, [certCategories, selectedCertFilter]);

  useEffect(() => {
    if (
      !selectedCertIssuer ||
      normalizeIssuer(selectedCertIssuer).toLowerCase() === "all"
    )
      return;
    const exists = certIssuers.some((issuer) =>
      issuerMatches(issuer, selectedCertIssuer),
    );
    if (!exists) {
      setSelectedCertIssuer("All");
    }
  }, [certIssuers, selectedCertIssuer]);

  const filteredCerts = useMemo(
    () =>
      filterCerts(certs, {
        category: selectedCertFilter,
        issuer: selectedCertIssuer,
      }),
    [certs, selectedCertFilter, selectedCertIssuer],
  );

  const scrollToSection = (event, sectionId) => {
    event.preventDefault();
    const target = pageRef.current?.querySelector(`#${sectionId}`);
    if (target) {
      target.scrollIntoView({
        behavior: prefersReducedMotion ? "auto" : "smooth",
        block: "start",
      });
    }
  };

  const wantedLevel = ROUTE.findIndex(({ id }) => id === activeSection);

  return (
    <div className={`portfolio-page ${live ? "is-live" : ""}`} ref={pageRef}>
      <ViceScene />
      <Intro play={live} />
      <MissionPassed />
      <ScrollHud />
      <GameLayer activeSection={activeSection} />
      {briefing !== null && filteredProjects[briefing] ? (
        <MissionBriefing
          project={filteredProjects[briefing]}
          position={briefing}
          total={filteredProjects.length}
          onMove={(step) =>
            setBriefing((briefing + step + filteredProjects.length) % filteredProjects.length)
          }
          onClose={() => setBriefing(null)}
        />
      ) : null}
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      <nav className="nav" aria-label="Main navigation">
        <a
          href="#hero"
          className="nav-brand"
          aria-label="Back to top"
          onClick={(event) => scrollToSection(event, "hero")}
        >
          CD
        </a>
        <div
          className={`nav-stars ${activeSection === "contact" ? "is-wanted" : ""}`}
          aria-label="Section navigation"
        >
          {ROUTE.map(({ id, label }, index) => (
            <a
              key={id}
              href={`#${id}`}
              className={`star ${index <= wantedLevel ? "is-lit" : ""}`}
              aria-label={label}
              aria-current={activeSection === id ? "true" : undefined}
              onClick={(event) => scrollToSection(event, id)}
            >
              <AiFillStar aria-hidden />
            </a>
          ))}
        </div>
        <div className="nav-actions">
          <ThemeToggle />
          <a href="mailto:chiragdhunna2468@gmail.com" className="btn-hire">
            Hire Me ↗
          </a>
        </div>
      </nav>

      <main id="main-content">
        {/* ── HERO ── */}
        <section id="hero" className="hero" aria-labelledby="hero-heading">
          <div className="container hero-inner">
            <div className="hero-grid">
              <div className="hero-copy" data-reveal>
                <h1
                  id="hero-heading"
                  className="hero-name"
                  aria-label={NAME.join(" ")}
                >
                  {NAME.map((word, row) => (
                    <span key={word} aria-hidden="true">
                      {word.split("").map((letter, index) => (
                        <span
                          className="letter"
                          key={index}
                          style={{ "--i": row * NAME[0].length + index }}
                        >
                          {letter}
                        </span>
                      ))}
                    </span>
                  ))}
                </h1>
                <div className="hero-rest">
                  <p className="hero-subtitle">
                    AI &amp; Cloud Engineer with 2+ years of experience building LLM
                    workflows, AI agents and cloud-native backends. I turn complex
                    requirements into reliable AI systems with Python, Java, AWS
                    and Azure.
                  </p>
                  <div className="hero-meta" aria-label="Career highlights">
                    <span className="tag">AI &amp; Cloud Engineer</span>
                    <span className="tag">AWS &amp; Azure Certified</span>
                    <span className="tag">Previously at TCS</span>
                    <span className="tag">Pune, India</span>
                    <span className="tag">RGPV CSE · 8.7/10</span>
                  </div>
                  <div className="hero-type" aria-live="polite">
                    <span className="accent">I build:</span>
                    <Typewriter still={prefersReducedMotion} />
                    <span className="sr-only">
                      AI agents and RAG systems, LLM workflows, conversational AI, cloud-native backends, MLOps tools
                    </span>
                  </div>
                  <div className="hero-actions">
                    <a
                      href="#projects"
                      className="btn btn-primary"
                      onClick={(event) => scrollToSection(event, "projects")}
                    >
                      View Projects
                    </a>
                    <a
                      href="/resume/Chirag_Dhunna.pdf"
                      className="btn"
                      download
                      onClick={() => {
                        passMission("You got Chirag's resume");
                        unlock("resume");
                      }}
                    >
                      Download Resume
                    </a>
                    <a href="mailto:chiragdhunna2468@gmail.com" className="btn">
                      Contact Me
                    </a>
                  </div>
                  <div className="social-links" aria-label="Social links">
                    <a
                      className="social-btn"
                      href="https://github.com/chiragdhunna"
                      target="_blank"
                      rel="noreferrer"
                      aria-label="GitHub"
                    >
                      <AiFillGithub />
                    </a>
                    <a
                      className="social-btn"
                      href="https://www.linkedin.com/in/chiragdhunna/"
                      target="_blank"
                      rel="noreferrer"
                      aria-label="LinkedIn"
                    >
                      <FaLinkedinIn />
                    </a>
                    <a
                      className="social-btn"
                      href="https://x.com/ChiragDhunna"
                      target="_blank"
                      rel="noreferrer"
                      aria-label="Twitter/X"
                    >
                      <AiOutlineTwitter />
                    </a>
                    <a
                      className="social-btn"
                      href="https://www.instagram.com/chiragdhunna/"
                      target="_blank"
                      rel="noreferrer"
                      aria-label="Instagram"
                    >
                      <AiFillInstagram />
                    </a>
                  </div>
                  <dl className="hero-stats" aria-label="Highlights">
                    {STATS.map(([value, name]) => (
                      <div key={name}>
                        <dt>{name}</dt>
                        <dd>{value}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              </div>
              <div className="hero-road" data-road>
                <div className="hero-play needs-scene">
                  <button type="button" className="nitro is-main" onClick={playRun}>
                    Play the Interview Run
                  </button>
                  <button
                    type="button"
                    className="nitro"
                    onClick={() => window.dispatchEvent(new Event(NITRO_EVENT))}
                  >
                    Hit the nitro
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        <div className="drive" data-drive="about" aria-hidden="true" />

        {/* ── ABOUT ── */}
        <section id="about" aria-labelledby="about-heading">
          <div className="container">
            <span className="section-label">02. About</span>
            <h2 id="about-heading" className="section-heading" data-reveal>
              Know Who I Am
            </h2>
            <p className="section-lead" data-reveal>
              Here's the short version: I am an AI and cloud engineer, most recently
              at TCS, building LLM workflows, AI agents and conversational AI on
              AWS and Azure. I care
              about clean delivery, measurable results, and shipping work
              that scales without unnecessary complexity.
            </p>

            <CharacterSwitch
              countProjects={getProjectCount}
              countCerts={(issuer) => countCerts(certs, { category: "All", issuer })}
            />
            <Flamingo id="about" at="72%" />

            {/* Two-column grid — quote left, experience right */}
            <div className="about-grid">
              {/* LEFT — Bio card */}
              <div className="quote-card" data-reveal>
                <div className="quote-card-inner">
                  <div className="quote-avatar-row">
                    <div className="quote-initials" aria-hidden="true">
                      CD
                    </div>
                    <div>
                      <p className="quote-name">Chirag Dhunna</p>
                      <p className="quote-location">
                        📍 Pune, Maharashtra, India
                      </p>
                    </div>
                  </div>

                  <p className="quote-body">
                    I'm an AI and cloud engineer who likes making AI systems dependable:
                    agents that can be tested, retrieval that can be trusted, and
                    models that are safe to release.
                  </p>

                  <div className="quote-divider" />

                  <p className="quote-hobbies-label">When I'm not coding:</p>
                  <ul className="about-list">
                    <li>Playing Games</li>
                    <li>Performing Stand Up Comedy</li>
                    <li>Travelling &amp; Exploring</li>
                  </ul>

                  <p className="signature">
                    "Do the thing which everyone thinks is not possible" —
                    Chirag
                  </p>
                </div>
              </div>

              {/* RIGHT — Experience timeline */}
              <div className="experience-section" data-reveal>
                <div className="exp-scroll-container">
                  <span className="lane" aria-hidden="true">
                    <svg className="lane-car" data-lane-car viewBox="0 0 20 40">
                      <rect x="2" y="2" width="16" height="36" rx="6" />
                      <path d="M5 13 H15 L14 19 H6 Z M6 28 H14 L15 32 H5 Z" />
                    </svg>
                  </span>
                  <div className="exp-card">
                    <div className="exp-timeline-dot" aria-hidden="true" />
                    <div className="exp-card-content">
                      <span className="exp-year">Apr 2025 – Nov 2026</span>
                      <h4 className="exp-title">
                        Cloud &amp; AI Application Developer
                      </h4>
                      <span className="exp-company">
                        Tata Consultancy Services
                      </span>
                      <p className="exp-description">
                        Built multi-step LLM workflows, AI agent tools and an enterprise
                        conversational AI platform on AWS and Azure, backed by Spring
                        Boot microservices.
                      </p>
                    </div>
                  </div>

                  <div className="exp-card">
                    <div className="exp-timeline-dot" aria-hidden="true" />
                    <div className="exp-card-content">
                      <span className="exp-year">Jan 2024 – Dec 2024</span>
                      <h4 className="exp-title">Software Engineer</h4>
                      <span className="exp-company">BlueMango Labs</span>
                      <p className="exp-description">
                        Integrated REST APIs and a message broker, delivered a low-latency
                        live-streaming pipeline on LiveKit, and automated releases
                        with CI/CD.
                      </p>
                    </div>
                  </div>

                  <div className="exp-card">
                    <div className="exp-timeline-dot" aria-hidden="true" />
                    <div className="exp-card-content">
                      <span className="exp-year">Jun 2020 – May 2024</span>
                      <h4 className="exp-title">B.E. Computer Science</h4>
                      <span className="exp-company">RGPV University</span>
                      <p className="exp-description">
                        <strong>GPA: 8.7 / 10.0</strong> — Strong foundation in
                        algorithms, systems design, and software engineering
                        principles.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <div className="drive" data-drive="stack" aria-hidden="true" />

        {/* ── STACK ── */}
        <section id="stack" aria-labelledby="stack-heading">
          <div className="container">
            <span className="section-label">03. Tech Stack</span>
            <h2 id="stack-heading" className="section-heading" data-reveal>
              The arsenal
            </h2>
            <p className="section-lead" data-reveal>
              My stack is centered on AI engineering: agents, retrieval and model
              reliability, running on AWS and Azure with solid backend services
              behind them.
            </p>

            <div className="stack-groups" style={{ marginTop: "30px" }}>
              {techGroups.map(({ title, items }) => (
                <div className="stack-group" data-reveal key={title}>
                  <h3>{title}</h3>
                  <div className="chips">
                    {items.map((item, index) => (
                      <span className="chip" key={item} style={{ "--i": index }}>
                        {item}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <Flamingo id="stack" at="34%" />
            <div className="contrib-wrap" data-reveal>
              <div className="contrib-head">
                <div>
                  <span className="section-label" style={{ marginBottom: 8 }}>
                    GitHub Activity
                  </span>
                  <h3 className="mini-title">Days I Code</h3>
                </div>
                <p>Last year on GitHub</p>
              </div>
              <div className="contrib-scroll">
                <div
                  id="contrib-grid"
                  role="img"
                  aria-label="GitHub contribution calendar"
                >
                  {contributions.length > 0 ? (
                    contributions.map((day, index) => (
                      <div
                        key={day.date}
                        className="contrib-cell"
                        title={`${day.date}: ${day.count} contributions`}
                        style={{
                          "--i": Math.floor(index / 7),
                          backgroundColor:
                            contributorColors[day.level] ||
                            contributorColors[0],
                        }}
                      />
                    ))
                  ) : (
                    <div
                      className="empty-state"
                      style={{ gridColumn: "1 / -1" }}
                    >
                      GitHub contribution activity is unavailable right now.
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        <div className="drive" data-drive="projects" aria-hidden="true" />

        {/* ── PROJECTS ── */}
        <section id="projects" aria-labelledby="projects-heading">
          <div className="container">
            <span className="section-label">04. Projects</span>
            <h2 id="projects-heading" className="section-heading" data-reveal>
              Missions completed
            </h2>
            <p className="section-lead" data-reveal>
              Things I designed, built and shipped. Open any mission for the full
              briefing, the code and a demo where there is one.
            </p>

            <div
              className="filter-bar"
              role="group"
              aria-label="Filter projects by category"
            >
              {FILTERS.map((filter) => {
                const active = categoryMatches(selectedFilter, filter);
                return (
                  <button
                    key={filter}
                    type="button"
                    className={`filter-pill ${active ? "active" : ""}`}
                    onClick={() => chooseProjectFilter(filter)}
                    aria-pressed={active}
                  >
                    <span>{filter}</span>
                    <span className="filter-count">
                      {getProjectCount(filter)}
                    </span>
                  </button>
                );
              })}
              <CategoryFilterDropdown
                categories={availableCategories}
                selected={selectedFilter}
                onSelect={chooseProjectFilter}
                getCount={getProjectCount}
                isActive={
                  !categoryMatches(selectedFilter, "All") &&
                  !defaultProjectCategories.some((cat) =>
                    categoryMatches(cat, selectedFilter),
                  )
                }
              />
            </div>

            <p className="projects-meta" aria-live="polite">
              Showing <strong>{shownProjects.length}</strong>
              {shownProjects.length < filteredProjects.length
                ? ` of ${filteredProjects.length}`
                : ""}{" "}
              {filteredProjects.length === 1 ? "project" : "projects"}
              {!categoryMatches(selectedFilter, "All") ? (
                <>
                  {" "}
                  in <strong>{selectedFilter}</strong>
                </>
              ) : null}
            </p>

            <div className="projects-grid" onPointerMove={tiltCard}>
              {shownProjects.length > 0 ? (
                shownProjects.map((project, index) => (
                  <article
                    className="project-card reveal"
                    key={`${project.slug || project.name}-${index}`}
                    data-reveal
                  >
                    {project.imageUrl ? (
                      <img
                        className="project-image"
                        loading="lazy"
                        src={project.imageUrl}
                        alt={project.name}
                      />
                    ) : (
                      <div className="project-image empty-media">No image</div>
                    )}
                    <div className="card-body">
                      <h3 className="card-title">
                        <button
                          type="button"
                          className="card-open"
                          aria-haspopup="dialog"
                          onClick={() => openBriefing(index)}
                        >
                          {project.name}
                        </button>
                      </h3>
                      <p className="card-description">
                        {project.description || ""}
                      </p>
                      <div className="card-tags">
                        {(project.categories || []).map((tag) => (
                          <span className="card-tag" key={tag}>
                            {tag}
                          </span>
                        ))}
                      </div>
                      <div className="card-actions">
                        {project.ghLink ? (
                          <a
                            className="project-btn primary"
                            href={project.ghLink}
                            target="_blank"
                            rel="noreferrer"
                          >
                            <i className="ti ti-brand-github" /> GitHub
                          </a>
                        ) : null}
                        {project.demoLink ? (
                          <a
                            className="project-btn"
                            href={project.demoLink}
                            target="_blank"
                            rel="noreferrer"
                          >
                            <i className="ti ti-world" /> Demo
                          </a>
                        ) : null}
                      </div>
                    </div>
                  </article>
                ))
              ) : (
                <div className="empty-state">
                  No projects available for this filter.
                </div>
              )}
            </div>
            <Flamingo id="projects" at="88%" />
            {shownProjects.length < filteredProjects.length ? (
              <button
                type="button"
                className="btn projects-more"
                onClick={() => setShowAllProjects(true)}
              >
                Show all {filteredProjects.length} missions
              </button>
            ) : null}
          </div>
        </section>

        <div className="drive" data-drive="certs" aria-hidden="true" />

        {/* ── CERTS ── */}
        <section id="certs" aria-labelledby="certs-heading">
          <div className="container">
            <span className="section-label">05. Certifications</span>
            <h2 id="certs-heading" className="section-heading" data-reveal>
              Trophies unlocked
            </h2>
            <p className="section-lead" data-reveal>
              Certified on both AWS and Azure, from the fundamentals up to
              professional and expert level.
            </p>
            {showCertFilterBar && (
              <>
                <div
                  className="filter-bar"
                  role="group"
                  aria-label="Filter certifications by category and issuer"
                >
                  <button
                    type="button"
                    className={`filter-pill ${
                      categoryMatches(selectedCertFilter, "All") &&
                      (!selectedCertIssuer ||
                        normalizeIssuer(selectedCertIssuer).toLowerCase() === "all")
                        ? "active"
                        : ""
                    }`}
                    onClick={() => {
                      setSelectedCertFilter("All");
                      setSelectedCertIssuer("All");
                    }}
                    aria-pressed={
                      categoryMatches(selectedCertFilter, "All") &&
                      (!selectedCertIssuer ||
                        normalizeIssuer(selectedCertIssuer).toLowerCase() === "all")
                    }
                  >
                    <span>All</span>
                    <span className="filter-count">
                      {countCerts(certs, {
                        category: "All",
                        issuer: selectedCertIssuer,
                      })}
                    </span>
                  </button>
                  {certCategories.length > 0 && (
                    <CategoryFilterDropdown
                      categories={certCategories}
                      selected={selectedCertFilter}
                      onSelect={setSelectedCertFilter}
                      getCount={(category) =>
                        countCerts(certs, {
                          category,
                          issuer: selectedCertIssuer,
                        })
                      }
                      isActive={!categoryMatches(selectedCertFilter, "All")}
                    />
                  )}
                  {showIssuerFilter && (
                    <CategoryFilterDropdown
                      label="Issuer"
                      allLabel="All issuers"
                      categories={certIssuers}
                      selected={selectedCertIssuer}
                      onSelect={setSelectedCertIssuer}
                      getCount={(issuer) =>
                        countCerts(certs, {
                          category: selectedCertFilter,
                          issuer,
                        })
                      }
                      isActive={
                        normalizeIssuer(selectedCertIssuer).toLowerCase() !== "all"
                      }
                    />
                  )}
                </div>

                <p className="projects-meta" aria-live="polite">
                  Showing <strong>{filteredCerts.length}</strong>{" "}
                  {filteredCerts.length === 1
                    ? "certification"
                    : "certifications"}
                  {!categoryMatches(selectedCertFilter, "All") ? (
                    <>
                      {" "}
                      in <strong>{selectedCertFilter}</strong>
                    </>
                  ) : null}
                  {normalizeIssuer(selectedCertIssuer).toLowerCase() !== "all" ? (
                    <>
                      {" "}
                      by <strong>{selectedCertIssuer}</strong>
                    </>
                  ) : null}
                </p>
              </>
            )}
            <Flamingo id="certs" at="6%" />
            <div className="cert-grid-wrap">
              {certs.length === 0 ? (
                <div className="empty-state">No certifications yet.</div>
              ) : filteredCerts.length > 0 ? (
                filteredCerts.map((cert, index) => {
                  const issuedYear = cert.issueDate
                    ? new Date(cert.issueDate).getFullYear()
                    : "";
                  return (
                    <article
                      className="cert-card reveal"
                      key={cert.id || cert.slug || index}
                      data-reveal
                    >
                      {cert.imageUrl ? (
                        <img
                          className="cert-image"
                          loading="lazy"
                          src={cert.imageUrl}
                          alt={cert.name}
                        />
                      ) : (
                        <div className="cert-image empty-media">No image</div>
                      )}
                      <div className="card-body">
                        <h3 className="card-title">{cert.name}</h3>
                        <p className="card-subtitle">
                          {cert.issuer}
                          {issuedYear ? ` · ${issuedYear}` : ""}
                        </p>
                        <div className="card-actions">
                          {cert.pdfUrl ? (
                            <a
                              className="card-link primary"
                              href={cert.pdfUrl}
                              target="_blank"
                              rel="noreferrer"
                            >
                              <i className="ti ti-file-certificate" /> View
                              Certificate ↗
                            </a>
                          ) : null}
                          {cert.credentialUrl ? (
                            <a
                              className="card-link"
                              href={cert.credentialUrl}
                              target="_blank"
                              rel="noreferrer"
                            >
                              <i className="ti ti-shield-check" /> Verify ↗
                            </a>
                          ) : null}
                        </div>
                      </div>
                    </article>
                  );
                })
              ) : (
                <div className="empty-state">
                  No certifications available for this filter.
                </div>
              )}
            </div>
          </div>
        </section>

        <div className="drive" data-drive="contact" aria-hidden="true" />

        {/* ── CONTACT ── */}
        <section
          id="contact"
          className="contact-section"
          aria-labelledby="contact-heading"
        >
          <div className="container">
            <span className="section-label">06. Contact</span>
            <h2 id="contact-heading" className="section-heading" data-reveal>
              Reach me before they do
            </h2>
            <p className="section-lead contact-copy" data-reveal>
              You made it to five stars. Pick what you need and the first email
              writes itself, or find me on any of these.
            </p>

            <OfferBuilder />
            <Flamingo id="contact" at="min(460px, 80%)" />

            <div className="contact-list" data-reveal>
              {[
                [
                  "GitHub",
                  "github.com/chiragdhunna",
                  "https://github.com/chiragdhunna",
                ],
                [
                  "LinkedIn",
                  "linkedin.com/in/chiragdhunna",
                  "https://www.linkedin.com/in/chiragdhunna/",
                ],
                [
                  "Twitter / X",
                  "x.com/ChiragDhunna",
                  "https://x.com/ChiragDhunna",
                ],
                [
                  "Instagram",
                  "instagram.com/chiragdhunna",
                  "https://www.instagram.com/chiragdhunna/",
                ],
              ].map(([label, text, href]) => (
                <a
                  className="contact-row"
                  href={href}
                  key={label}
                  target="_blank"
                  rel="noreferrer"
                >
                  <div><strong>{label}</strong><br /><span>{text}</span></div>
                  <i className="ti ti-arrow-up-right" />
                </a>
              ))}
              <a
                className="contact-row"
                href="mailto:chiragdhunna2468@gmail.com"
              >
                <div><strong>Email</strong><br /><span>chiragdhunna2468@gmail.com</span></div>
                <i className="ti ti-mail" />
              </a>
            </div>
          </div>
        </section>
      </main>

      <footer className="portfolio-footer">
        <div className="footer-inner">
          <p>Chirag Dhunna · Portfolio CMS v2 · Admin Panel</p>
          <a
            href="/admin"
            className="admin-footer-link"
            aria-label="Admin panel"
          >
            Admin Panel
          </a>
        </div>
      </footer>
    </div>
  );
}

export default Portfolio;
