import React, { useEffect, useRef, useState } from "react";
import { AiOutlineClose, AiOutlineMessage, AiOutlineSend } from "react-icons/ai";
import { MAX_QUESTION, askChat, splitLinks } from "./chatApi";
import "./ChatWidget.css";

// Opens the chat with a question from elsewhere on the page.
export const ASK_EVENT = "chat:ask";

const SUGGESTIONS = [
  "What does Chirag do?",
  "Which AI projects has Chirag built?",
  "What certifications does Chirag have?",
];

function MessageText({ text }) {
  return splitLinks(text).map((part, i) =>
    typeof part === "string" ? (
      part
    ) : (
      <a key={i} href={part.href} target="_blank" rel="noreferrer">
        {part.label}
      </a>
    ),
  );
}

function ProjectLinks({ links }) {
  if (!links?.length) return null;
  return (
    <ul className="chat-links" aria-label="Project links">
      {links.map(({ name, code, demo }) => (
        <li key={name}>
          <span>{name}</span>
          {code ? (
            <a href={code} target="_blank" rel="noreferrer" aria-label={`${name} code`}>
              Code
            </a>
          ) : null}
          {demo ? (
            <a href={demo} target="_blank" rel="noreferrer" aria-label={`${name} demo`}>
              Demo
            </a>
          ) : null}
        </li>
      ))}
    </ul>
  );
}

function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState("");
  const [waiting, setWaiting] = useState(false);
  const inputRef = useRef(null);
  const toggleRef = useRef(null);
  const logRef = useRef(null);
  const wasOpenRef = useRef(false);

  // Runs after rendering: on phones the bubble is hidden while the chat is open,
  // so it cannot take the focus back any earlier.
  useEffect(() => {
    if (open) inputRef.current?.focus();
    else if (wasOpenRef.current) toggleRef.current?.focus();
    wasOpenRef.current = open;
  }, [open]);

  useEffect(() => {
    // Show the latest question at the top, so long answers start in view.
    const questions = logRef.current?.querySelectorAll(".chat-message.user");
    const latest = questions?.[questions.length - 1];
    if (latest) logRef.current.scrollTop = latest.offsetTop - 12;
  }, [messages, waiting, open]);

  const close = () => setOpen(false);

  const ask = async (text) => {
    const question = text.trim();
    if (!question || waiting) return;

    const next = [...messages, { role: "user", content: question }];
    setMessages(next);
    setDraft("");
    setWaiting(true);
    inputRef.current?.focus();
    const answer = await askChat(next);
    setMessages([...next, answer]);
    setWaiting(false);
  };

  const askRef = useRef(ask);
  askRef.current = ask;
  useEffect(() => {
    const handleAsk = (event) => {
      setOpen(true);
      askRef.current(event.detail);
    };
    window.addEventListener(ASK_EVENT, handleAsk);
    return () => window.removeEventListener(ASK_EVENT, handleAsk);
  }, []);

  return (
    <div className={`chat-widget${open ? " is-open" : ""}`}>
      {open ? (
        <section
          id="chat-panel"
          className="chat-panel"
          role="dialog"
          aria-label="Ask about Chirag"
          onKeyDown={(event) => event.key === "Escape" && close()}
        >
          <header className="chat-header">
            <div>
              <p className="chat-title">Ask about Chirag</p>
              <p className="chat-note">AI answers from this site. It can make mistakes.</p>
            </div>
            <button type="button" className="chat-close" onClick={close} aria-label="Close chat">
              <AiOutlineClose aria-hidden="true" />
            </button>
          </header>

          <div className="chat-log" ref={logRef} role="log" aria-live="polite">
            {messages.length === 0 ? (
              <div className="chat-empty">
                <p>Ask about experience, projects, skills or certifications.</p>
                {SUGGESTIONS.map((suggestion) => (
                  <button type="button" key={suggestion} onClick={() => ask(suggestion)}>
                    {suggestion}
                  </button>
                ))}
              </div>
            ) : null}
            {messages.map(({ role, content, error, links }, i) => (
              <div key={i} className={`chat-message ${role}${error ? " error" : ""}`}>
                <MessageText text={content} />
                <ProjectLinks links={links} />
              </div>
            ))}
            {waiting ? (
              <div className="chat-message assistant chat-waiting">Thinking…</div>
            ) : null}
          </div>

          <form
            className="chat-form"
            onSubmit={(event) => {
              event.preventDefault();
              ask(draft);
            }}
          >
            <input
              ref={inputRef}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              maxLength={MAX_QUESTION}
              placeholder="Type a question"
              aria-label="Your question"
              autoComplete="off"
            />
            <button type="submit" disabled={waiting || !draft.trim()} aria-label="Send question">
              <AiOutlineSend aria-hidden="true" />
            </button>
          </form>
        </section>
      ) : null}

      <button
        type="button"
        ref={toggleRef}
        className="chat-toggle"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-controls={open ? "chat-panel" : undefined}
        aria-label={open ? "Close chat" : "Ask about Chirag"}
      >
        {open ? <AiOutlineClose aria-hidden="true" /> : <AiOutlineMessage aria-hidden="true" />}
      </button>
    </div>
  );
}

export default ChatWidget;
