import React, { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import CertForm from "./CertForm";
import ProjectForm from "./ProjectForm";
import ResumeForm from "./ResumeForm";
import { deleteProject, deleteCertification } from "./githubApi";
import Character from "../Game/Character";
import ThemeToggle from "../Theme/ThemeToggle";
import MissionPassed, { passMission } from "../Vice/MissionPassed";
import { FaAward, FaFileAlt, FaRocket } from "react-icons/fa";
import "./AdminTheme.css";
import "./AdminDashboard.css";

const projectsDataUrl = `${import.meta.env.BASE_URL}data/projects.json`;
const certsDataUrl = `${import.meta.env.BASE_URL}data/certs.json`;

// ─────────────────────────────────────────────
// Custom hook: smart polling until data matches
// ─────────────────────────────────────────────
function useSyncPoller() {
  const pollerRef = useRef(null);

  // Clears any running poller
  const stopPolling = useCallback(() => {
    if (pollerRef.current) {
      clearInterval(pollerRef.current);
      pollerRef.current = null;
    }
  }, []);

  /**
   * Starts polling a URL every `intervalMs`.
   * Calls `onData(freshData)` each tick so the caller can update UI.
   * Stops when `isDone(freshData)` returns true, or after `maxMs`.
   */
  const startPolling = useCallback(
    ({ url, onData, isDone, intervalMs = 5000, maxMs = 90000 }) => {
      stopPolling(); // clear previous poller first

      const startedAt = Date.now();

      pollerRef.current = setInterval(async () => {
        // Hard timeout — stop polling after maxMs regardless
        if (Date.now() - startedAt > maxMs) {
          stopPolling();
          return;
        }

        try {
          const res = await fetch(`${url}?t=${Date.now()}`, {
            cache: "no-store",
            headers: { Pragma: "no-cache" },
          });
          if (!res.ok) return;
          const data = await res.json();
          const fresh = Array.isArray(data) ? data : [];

          onData(fresh); // always update UI with latest data

          if (isDone(fresh)) {
            stopPolling(); // deploy caught up — no need to keep polling
          }
        } catch {
          // network blip — keep polling silently
        }
      }, intervalMs);
    },
    [stopPolling],
  );

  // Cleanup on unmount
  useEffect(() => () => stopPolling(), [stopPolling]);

  return { startPolling, stopPolling };
}

// ─────────────────────────────────────────────
// CertsTab
// ─────────────────────────────────────────────
function CertsTab({ onItems }) {
  const [certs, setCerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false); // subtle sync indicator
  const [search, setSearch] = useState("");
  const [editingCert, setEditingCert] = useState(null);
  const [confirmDeleteSlug, setConfirmDeleteSlug] = useState(null);
  const [deletingSlug, setDeletingSlug] = useState(null);
  const [deleteError, setDeleteError] = useState("");

  const { startPolling, stopPolling } = useSyncPoller();

  const fetchCerts = () => {
    setLoading(true);
    fetch(`${certsDataUrl}?t=${Date.now()}`, {
      cache: "no-store",
      headers: { Pragma: "no-cache" },
    })
      .then((r) => (r.ok ? r.json() : []))
      .then((d) => setCerts(Array.isArray(d) ? d : []))
      .catch(() => setCerts([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (!loading) onItems(certs);
  }, [certs, loading, onItems]);

  useEffect(() => {
    fetchCerts();
    return () => stopPolling(); // cleanup on unmount
  }, []);

  // Called after add/edit success — wait for deploy to reflect new data
  const handleEditSuccess = () => {
    passMission("Certification saved. It goes live in about a minute");
    setEditingCert(null);
    setSyncing(true);
    // We don't know the new slug easily here, so just poll until count changes
    // or just stop after first successful fetch post-deploy
    startPolling({
      url: certsDataUrl,
      onData: (fresh) => setCerts(fresh),
      isDone: () => true, // stop after first successful re-fetch post-deploy
      intervalMs: 6000,
      maxMs: 90000,
    });
    setTimeout(() => setSyncing(false), 90000);
  };

  const handleDeleteConfirm = async (slug) => {
    setDeletingSlug(slug);
    setDeleteError("");
    try {
      await deleteCertification(slug);
      setConfirmDeleteSlug(null);
      if (editingCert?.slug === slug) setEditingCert(null);

      // ✅ 1. Optimistic — remove instantly from UI
      setCerts((prev) => prev.filter((c) => c.slug !== slug));

      // ✅ 2. Smart poll — keep re-fetching until GitHub Pages confirms deletion
      setSyncing(true);
      startPolling({
        url: certsDataUrl,
        onData: (fresh) => setCerts(fresh),
        // Stop only when the deleted slug is genuinely gone from deployed data
        isDone: (fresh) => !fresh.some((c) => c.slug === slug),
        intervalMs: 5000,
        maxMs: 90000,
      });
      // Hide syncing indicator after max wait regardless
      setTimeout(() => setSyncing(false), 90000);
    } catch (err) {
      setDeleteError(err.message);
    } finally {
      setDeletingSlug(null);
    }
  };

  const filtered = certs.filter(
    (c) =>
      c.name?.toLowerCase().includes(search.toLowerCase()) ||
      c.issuer?.toLowerCase().includes(search.toLowerCase()),
  );

  const isEditing = !!editingCert;

  return (
    <div className="cms-shell">
      <div className="proj-sidebar">
        <div className="sidebar-head">
          <span className="sidebar-label">certifications</span>
          <span className="sidebar-count">
            {search ? `${filtered.length}/${certs.length}` : certs.length}
          </span>
          {/* ✅ Subtle sync pill — no spinner, no loading state */}
          {syncing && (
            <span className="sync-badge">
              <i className="ti ti-cloud-upload" aria-hidden="true"></i>
              deploying…
            </span>
          )}
        </div>

        <div className="sidebar-search">
          <div className="sidebar-search-wrap">
            <i
              className="ti ti-search sidebar-search-icon"
              aria-hidden="true"
            ></i>
            <input
              className="sidebar-search-input"
              type="text"
              placeholder="Search certifications"
              aria-label="Search certifications"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div className="proj-list">
          {loading ? (
            <div className="empty-state">
              <i className="ti ti-loader-2 empty-icon" aria-hidden="true"></i>
              loading…
            </div>
          ) : filtered.length === 0 ? (
            <div className="empty-state">
              <i
                className="ti ti-certificate-off empty-icon"
                aria-hidden="true"
              ></i>
              {search ? `no results for "${search}"` : "no certs yet"}
            </div>
          ) : (
            filtered.map((c) => {
              const isActive = editingCert?.slug === c.slug;
              const isConfirming = confirmDeleteSlug === c.slug;
              const isDeleting = deletingSlug === c.slug;

              return (
                <div
                  key={c.slug}
                  className={`proj-item ${isActive ? "active" : ""}`}
                >
                  <div className="proj-thumb">
                    {c.imageUrl ? (
                      <img
                        src={c.imageUrl}
                        alt={c.name}
                        onError={(e) => {
                          e.target.style.display = "none";
                        }}
                      />
                    ) : (
                      c.name?.slice(0, 2).toUpperCase()
                    )}
                  </div>
                  <div className="proj-info">
                    <div className="proj-name">{c.name}</div>
                    <div className="proj-cats">
                      <span className="proj-cat">{c.issuer}</span>
                    </div>
                  </div>

                  {isConfirming ? (
                    <div className="delete-row">
                      <span className="confirm-text">delete?</span>
                      <button
                        className="confirm-yes"
                        onClick={() => handleDeleteConfirm(c.slug)}
                        disabled={isDeleting}
                      >
                        {isDeleting ? "…" : "yes"}
                      </button>
                      <button
                        className="confirm-no"
                        onClick={() => {
                          setConfirmDeleteSlug(null);
                          setDeleteError("");
                        }}
                        disabled={isDeleting}
                      >
                        no
                      </button>
                    </div>
                  ) : (
                    <div className="proj-actions">
                      <button
                        className="proj-act edit"
                        onClick={() => {
                          setEditingCert(c);
                          setConfirmDeleteSlug(null);
                        }}
                      >
                        edit
                      </button>
                      <button
                        className="proj-act del"
                        onClick={() => {
                          setConfirmDeleteSlug(c.slug);
                          setDeleteError("");
                        }}
                      >
                        del
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {deleteError && <div className="delete-error-bar">{deleteError}</div>}

        <div className="add-row">
          <button
            className="add-btn"
            onClick={() => {
              setEditingCert(null);
              setSearch("");
            }}
          >
            <i className="ti ti-plus" aria-hidden="true"></i>
            new certification
          </button>
        </div>
      </div>

      <div className="proj-main">
        <div className="main-topbar">
          <div>
            <div className="mode-title">
              {isEditing ? `Edit ${editingCert.name}` : "New certification"}
            </div>
          </div>
          {isEditing && (
            <button className="cancel-btn" onClick={() => setEditingCert(null)}>
              Cancel
            </button>
          )}
        </div>

        <CertForm
          key={editingCert?.slug ?? "new-cert"}
          editCert={editingCert}
          existingCerts={certs}
          onSuccess={handleEditSuccess}
          onCancelEdit={() => setEditingCert(null)}
        />
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// ProjectsTab
// ─────────────────────────────────────────────
function ProjectsTab({ onItems }) {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [search, setSearch] = useState("");
  const [editingProject, setEditingProject] = useState(null);
  const [confirmDeleteSlug, setConfirmDeleteSlug] = useState(null);
  const [deletingSlug, setDeletingSlug] = useState(null);
  const [deleteError, setDeleteError] = useState("");

  const { startPolling, stopPolling } = useSyncPoller();

  const fetchProjects = () => {
    setLoading(true);
    fetch(`${projectsDataUrl}?t=${Date.now()}`, {
      cache: "no-store",
      headers: { Pragma: "no-cache" },
    })
      .then((r) => (r.ok ? r.json() : []))
      .then((d) => setProjects(Array.isArray(d) ? d : []))
      .catch(() => setProjects([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (!loading) onItems(projects);
  }, [projects, loading, onItems]);

  useEffect(() => {
    fetchProjects();
    return () => stopPolling();
  }, []);

  const handleEditSuccess = () => {
    passMission("Project saved. It goes live in about a minute");
    setEditingProject(null);
    setSyncing(true);
    startPolling({
      url: projectsDataUrl,
      onData: (fresh) => setProjects(fresh),
      isDone: () => true,
      intervalMs: 6000,
      maxMs: 90000,
    });
    setTimeout(() => setSyncing(false), 90000);
  };

  const handleDeleteConfirm = async (slug) => {
    setDeletingSlug(slug);
    setDeleteError("");
    try {
      await deleteProject(slug);
      setConfirmDeleteSlug(null);
      if (editingProject?.slug === slug) setEditingProject(null);

      // ✅ 1. Optimistic removal
      setProjects((prev) => prev.filter((p) => p.slug !== slug));

      // ✅ 2. Smart polling until deploy confirms deletion
      setSyncing(true);
      startPolling({
        url: projectsDataUrl,
        onData: (fresh) => setProjects(fresh),
        isDone: (fresh) => !fresh.some((p) => p.slug === slug),
        intervalMs: 5000,
        maxMs: 90000,
      });
      setTimeout(() => setSyncing(false), 90000);
    } catch (err) {
      setDeleteError(err.message);
    } finally {
      setDeletingSlug(null);
    }
  };

  const filtered = projects.filter(
    (p) =>
      p.name?.toLowerCase().includes(search.toLowerCase()) ||
      p.categories?.some((c) => c.toLowerCase().includes(search.toLowerCase())),
  );

  const isEditing = !!editingProject;

  return (
    <div className="cms-shell">
      <div className="proj-sidebar">
        <div className="sidebar-head">
          <span className="sidebar-label">projects</span>
          <span className="sidebar-count">
            {search ? `${filtered.length}/${projects.length}` : projects.length}
          </span>
          {syncing && (
            <span className="sync-badge">
              <i className="ti ti-cloud-upload" aria-hidden="true"></i>
              deploying…
            </span>
          )}
        </div>

        <div className="sidebar-search">
          <div className="sidebar-search-wrap">
            <i
              className="ti ti-search sidebar-search-icon"
              aria-hidden="true"
            ></i>
            <input
              className="sidebar-search-input"
              type="text"
              placeholder="Search projects"
              aria-label="Search projects"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div className="proj-list">
          {loading ? (
            <div className="empty-state">
              <i className="ti ti-loader-2 empty-icon" aria-hidden="true"></i>
              loading…
            </div>
          ) : filtered.length === 0 ? (
            <div className="empty-state">
              <i className="ti ti-folder-off empty-icon" aria-hidden="true"></i>
              {search ? `no results for "${search}"` : "no projects yet"}
            </div>
          ) : (
            filtered.map((p) => {
              const isActive = editingProject?.slug === p.slug;
              const isConfirming = confirmDeleteSlug === p.slug;
              const isDeleting = deletingSlug === p.slug;

              return (
                <div
                  key={p.slug}
                  className={`proj-item ${isActive ? "active" : ""}`}
                >
                  <div className="proj-thumb">
                    {p.imageUrl ? (
                      <img
                        src={p.imageUrl}
                        alt={p.name}
                        onError={(e) => {
                          e.target.style.display = "none";
                        }}
                      />
                    ) : (
                      p.name?.slice(0, 2).toUpperCase()
                    )}
                  </div>
                  <div className="proj-info">
                    <div className="proj-name">{p.name}</div>
                    <div className="proj-cats">
                      {p.categories?.map((c) => (
                        <span key={c} className="proj-cat">
                          {c}
                        </span>
                      ))}
                    </div>
                  </div>

                  {isConfirming ? (
                    <div className="delete-row">
                      <span className="confirm-text">delete?</span>
                      <button
                        className="confirm-yes"
                        onClick={() => handleDeleteConfirm(p.slug)}
                        disabled={isDeleting}
                      >
                        {isDeleting ? "…" : "yes"}
                      </button>
                      <button
                        className="confirm-no"
                        onClick={() => {
                          setConfirmDeleteSlug(null);
                          setDeleteError("");
                        }}
                        disabled={isDeleting}
                      >
                        no
                      </button>
                    </div>
                  ) : (
                    <div className="proj-actions">
                      <button
                        className="proj-act edit"
                        onClick={() => {
                          setEditingProject(p);
                          setConfirmDeleteSlug(null);
                        }}
                      >
                        edit
                      </button>
                      <button
                        className="proj-act del"
                        onClick={() => {
                          setConfirmDeleteSlug(p.slug);
                          setDeleteError("");
                        }}
                      >
                        del
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {deleteError && <div className="delete-error-bar">{deleteError}</div>}

        <div className="add-row">
          <button
            className="add-btn"
            onClick={() => {
              setEditingProject(null);
              setSearch("");
            }}
          >
            <i className="ti ti-plus" aria-hidden="true"></i>
            new project
          </button>
        </div>
      </div>

      <div className="proj-main">
        <div className="main-topbar">
          <div>
            <div className="mode-title">
              {isEditing ? `Edit ${editingProject.name}` : "New project"}
            </div>
          </div>
          {isEditing && (
            <button
              className="cancel-btn"
              onClick={() => setEditingProject(null)}
            >
              Cancel
            </button>
          )}
        </div>

        <ProjectForm
          key={editingProject?.slug ?? "new-project"}
          editProject={editingProject}
          onSuccess={handleEditSuccess}
          onCancelEdit={() => setEditingProject(null)}
        />
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// AdminDashboard
// ─────────────────────────────────────────────
const TABS = [
  { id: "certifications", label: "Certifications", place: "The Trophies", who: "cloud", Icon: FaAward },
  { id: "projects", label: "Projects", place: "The Missions", who: "engineer", Icon: FaRocket },
  { id: "resume", label: "Resume", place: "The Dossier", who: "explorer", Icon: FaFileAlt },
];

const loadList = (url) =>
  fetch(`${url}?t=${Date.now()}`, { cache: "no-store" })
    .then((response) => (response.ok ? response.json() : []))
    .then((data) => (Array.isArray(data) ? data : []))
    .catch(() => []);

const newest = (lists) =>
  lists
    .flat()
    .filter((item) => item.createdAt)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))[0];

function AdminDashboard({ onLogout }) {
  const [activeTab, setActiveTab] = useState("certifications");
  const [projects, setProjects] = useState(null);
  const [certs, setCerts] = useState(null);
  const navigate = useNavigate();
  const tab = TABS.find(({ id }) => id === activeTab);
  const latest = newest([projects || [], certs || []]);

  // The open tab loads and reports its own list; this fills in the other one.
  useEffect(() => {
    let gone = false;
    loadList(projectsDataUrl).then((list) => !gone && setProjects((now) => now || list));
    loadList(certsDataUrl).then((list) => !gone && setCerts((now) => now || list));
    return () => {
      gone = true;
    };
  }, []);

  return (
    <div className="admin-dashboard">
      <MissionPassed />
      <header className="admin-header">
        <h1>The Safehouse</h1>
        <div className="admin-header-right">
          <ThemeToggle />
          <button className="home-btn" onClick={() => navigate("/")} aria-label="View the site">
            <span aria-hidden="true">←</span>
            <span className="home-btn-text">View the site</span>
          </button>
          <button onClick={onLogout} className="logout-btn">
            Log out
          </button>
        </div>
      </header>

      <div className="admin-banner">
        <div className="admin-art cast-stage" key={tab.who}>
          <Character who={tab.who} />
        </div>
        <div className="admin-banner-side">
          <h2 className="admin-place">{tab.place}</h2>
          <dl className="admin-stats">
            <div>
              <dt>Projects</dt>
              <dd>{projects ? projects.length : "…"}</dd>
            </div>
            <div>
              <dt>Certifications</dt>
              <dd>{certs ? certs.length : "…"}</dd>
            </div>
            {latest ? (
              <div>
                <dt>Latest addition</dt>
                <dd title={latest.name}>{latest.name}</dd>
              </div>
            ) : null}
          </dl>
          <nav className="admin-tabs" aria-label="Admin sections">
            {TABS.map(({ id, label, Icon }) => (
              <button
                key={id}
                className={`tab-button ${activeTab === id ? "active" : ""}`}
                aria-current={activeTab === id ? "page" : undefined}
                onClick={() => setActiveTab(id)}
              >
                <Icon aria-hidden="true" />
                {label}
              </button>
            ))}
          </nav>
        </div>
      </div>

      <main className="admin-content">
        {activeTab === "certifications" && <CertsTab onItems={setCerts} />}
        {activeTab === "projects" && <ProjectsTab onItems={setProjects} />}
        {activeTab === "resume" && (
          <ResumeForm
            onSuccess={() => passMission("Resume uploaded. It goes live in about a minute")}
          />
        )}
      </main>
    </div>
  );
}

export default AdminDashboard;
