import React, { useEffect, useMemo, useState } from "react";
import "./JobDashboard.css";

const DEFAULT_JOBS = [
  {
    id: "job_1",
    company: "Nimbus Labs",
    role: "Frontend Engineer",
    location: "Remote",
    status: "Interview",
    priority: "High",
    appliedDate: "2026-03-22",
    updatedAt: "2026-04-16",
    salaryRange: "$120k–$150k",
    tags: ["React", "TypeScript", "Design Systems"],
    notes: "Panel interview next week. Prep: accessibility + perf questions.",
    link: "https://example.com/jobs/nimbus-frontend",
  },
  {
    id: "job_2",
    company: "Orchid Finance",
    role: "Full-Stack Developer",
    location: "Austin, TX",
    status: "Applied",
    priority: "Medium",
    appliedDate: "2026-04-10",
    updatedAt: "2026-04-10",
    salaryRange: "$110k–$140k",
    tags: ["Node", "Postgres"],
    notes: "Sent referral through Sam. Waiting for recruiter screen.",
    link: "https://example.com/jobs/orchid-fullstack",
  },
  {
    id: "job_3",
    company: "SolarCart",
    role: "UI Engineer",
    location: "New York, NY",
    status: "Offer",
    priority: "High",
    appliedDate: "2026-02-28",
    updatedAt: "2026-04-12",
    salaryRange: "$140k–$165k",
    tags: ["React", "CSS", "UX"],
    notes: "Offer received. Negotiation: sign-on + equity refresh.",
    link: "https://example.com/jobs/solarcart-ui",
  },
  {
    id: "job_4",
    company: "Atlas Robotics",
    role: "Software Engineer",
    location: "Boston, MA",
    status: "Rejected",
    priority: "Low",
    appliedDate: "2026-03-05",
    updatedAt: "2026-03-19",
    salaryRange: "$130k–$160k",
    tags: ["Systems", "C++"],
    notes: "No response after onsite.",
    link: "https://example.com/jobs/atlas-swe",
  },
];

const STATUSES = ["Applied", "Interview", "Offer", "Rejected"];
const PRIORITIES = ["Low", "Medium", "High"];

function isJobStatus(v) {
  return STATUSES.includes(v);
}

function isJobPriority(v) {
  return PRIORITIES.includes(v);
}

function formatDate(iso) {
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "2-digit" });
}

function cmpDateDesc(a, b) {
  return new Date(b).getTime() - new Date(a).getTime();
}

function badgeToneForStatus(status) {
  switch (status) {
    case "Applied":
      return "neutral";
    case "Interview":
      return "info";
    case "Offer":
      return "success";
    case "Rejected":
      return "danger";
    default:
      return "neutral";
  }
}

function badgeToneForPriority(priority) {
  switch (priority) {
    case "Low":
      return "neutral";
    case "Medium":
      return "warn";
    case "High":
      return "danger";
    default:
      return "neutral";
  }
}

function summarize(jobs) {
  const byStatus = { Applied: 0, Interview: 0, Offer: 0, Rejected: 0 };
  for (const j of jobs) byStatus[j.status] += 1;
  return {
    total: jobs.length,
    byStatus,
    active: jobs.length - byStatus.Rejected,
  };
}

function Chip({ label }) {
  return <span className="jd-chip">{label}</span>;
}

function Badge({ tone, children }) {
  return (
    <span className={`jd-badge jd-badge--${tone}`} aria-label={typeof children === "string" ? children : undefined}>
      {children}
    </span>
  );
}

function IconButton({ label, onClick, children, variant = "ghost" }) {
  return (
    <button type="button" className={`jd-iconBtn jd-iconBtn--${variant}`} aria-label={label} onClick={onClick}>
      {children}
    </button>
  );
}

function StatusPill({ value, onChange }) {
  return (
    <div className="jd-pillGroup" role="radiogroup" aria-label="Status filter">
      {STATUSES.map((s) => (
        <button
          key={s}
          type="button"
          className={`jd-pill ${value === s ? "jd-pill--active" : ""}`}
          role="radio"
          aria-checked={value === s}
          onClick={() => onChange(s)}
        >
          {s}
        </button>
      ))}
    </div>
  );
}

export function JobDashboard({ jobs = DEFAULT_JOBS, onAddJob, onEditJob, onOpenLink }) {
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [status, setStatus] = useState("All");
  const [priority, setPriority] = useState("All");
  const [location, setLocation] = useState("All");
  const [sort, setSort] = useState("updatedAt");
  const [selectedId, setSelectedId] = useState(jobs[0]?.id ?? null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(query);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [query]);

  const stats = useMemo(() => summarize(jobs), [jobs]);
  const locationOptions = useMemo(() => ["All", ...new Set(jobs.map((job) => job.location))], [jobs]);

  const filtered = useMemo(() => {
    const q = debouncedQuery.trim().toLowerCase();
    return jobs
      .filter((j) => {
        if (status !== "All" && j.status !== status) return false;
        if (priority !== "All" && j.priority !== priority) return false;
        if (location !== "All" && j.location !== location) return false;
        if (!q) return true;
        const hay = `${j.company} ${j.role} ${j.location} ${(j.tags ?? []).join(" ")} ${j.status} ${j.priority}`.toLowerCase();
        return hay.includes(q);
      })
      .slice()
      .sort((a, b) => cmpDateDesc(a[sort], b[sort]));
  }, [debouncedQuery, jobs, location, priority, sort, status]);

  const selected = useMemo(() => filtered.find((j) => j.id === selectedId) ?? filtered[0] ?? null, [filtered, selectedId]);

  const trendText = useMemo(() => {
    const interviews = stats.byStatus.Interview;
    const offers = stats.byStatus.Offer;
    if (offers > 0) return "Momentum is strong — keep negotiating.";
    if (interviews > 0) return "Interviews in flight — prep your loops.";
    if (stats.total > 0) return "Time to follow up and apply to a few more.";
    return "Add your first application to get started.";
  }, [stats.byStatus.Interview, stats.byStatus.Offer, stats.total]);

  function handleOpenLink(job) {
    if (!job.link) return;
    if (onOpenLink) onOpenLink(job.link, job);
    else window.open(job.link, "_blank", "noopener,noreferrer");
  }

  return (
    <div className="jd-root">
      <header className="jd-header">
        <div className="jd-titleBlock">
          <div className="jd-titleRow">
            <h2 className="jd-title">Job Dashboard</h2>
            <span className="jd-subtle">Track applications, interviews, and offers.</span>
          </div>
          <div className="jd-kicker">{trendText}</div>
        </div>
        <div className="jd-actions">
          <button type="button" className="jd-btn jd-btn--primary" onClick={onAddJob}>+ Add job</button>
          <IconButton label="Notifications"><span>🔔</span></IconButton>
          <IconButton label="Settings"><span>⚙</span></IconButton>
        </div>
      </header>

      <section className="jd-metrics" aria-label="Summary metrics">
        <div className="jd-card jd-card--metric"><div className="jd-metricLabel">Total</div><div className="jd-metricValue">{stats.total}</div></div>
        <div className="jd-card jd-card--metric"><div className="jd-metricLabel">Active</div><div className="jd-metricValue">{stats.active}</div></div>
        <div className="jd-card jd-card--metric"><div className="jd-metricLabel">Interviews</div><div className="jd-metricValue">{stats.byStatus.Interview}</div></div>
        <div className="jd-card jd-card--metric"><div className="jd-metricLabel">Offers</div><div className="jd-metricValue">{stats.byStatus.Offer}</div></div>
      </section>

      <section className="jd-panel">
        <div className="jd-toolbar">
          <div className="jd-search">
            <input className="jd-input" placeholder="Search company, role, location, tags…" value={query} onChange={(e) => setQuery(e.target.value)} />
          </div>
          <div className="jd-filters">
            <div className="jd-filter">
              <span className="jd-filterLabel">Status</span>
              <select className="jd-select" value={status} onChange={(e) => setStatus(e.target.value === "All" ? "All" : isJobStatus(e.target.value) ? e.target.value : "All")}>
                <option value="All">All</option>
                {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className="jd-filter">
              <span className="jd-filterLabel">Priority</span>
              <select className="jd-select" value={priority} onChange={(e) => setPriority(e.target.value === "All" ? "All" : isJobPriority(e.target.value) ? e.target.value : "All")}>
                <option value="All">All</option>
                {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            <div className="jd-filter">
              <span className="jd-filterLabel">Location</span>
              <select className="jd-select" value={location} onChange={(e) => setLocation(e.target.value)}>
                {locationOptions.map((loc) => <option key={loc} value={loc}>{loc}</option>)}
              </select>
            </div>
          </div>
        </div>

        <div className="jd-content">
          <div className="jd-tableWrap" role="region" aria-label="Jobs list">
            <table className="jd-table">
              <thead><tr><th>Company</th><th>Role</th><th>Status</th><th /></tr></thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr><td colSpan={4}><div className="jd-empty"><div className="jd-emptyTitle">No matches</div></div></td></tr>
                ) : filtered.map((j) => (
                  <tr key={j.id} className={selected?.id === j.id ? "jd-row jd-row--selected" : "jd-row"}>
                    <td><button type="button" className="jd-rowLink" onClick={() => setSelectedId(j.id)}>{j.company}</button></td>
                    <td>{j.role}</td>
                    <td><Badge tone={badgeToneForStatus(j.status)}>{j.status}</Badge></td>
                    <td className="jd-rowActions">
                      <IconButton label="Edit" onClick={() => (onEditJob ? onEditJob(j) : undefined)} variant="ghost"><span>✎</span></IconButton>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <aside className="jd-drawer" aria-label="Selected job details">
            {selected ? (
              <div className="jd-card jd-card--drawer">
                <div className="jd-drawerCompany">{selected.company}</div>
                <div className="jd-drawerRole">{selected.role}</div>
                <div className="jd-drawerSection">
                  <StatusPill value={selected.status} onChange={() => {}} />
                </div>
                <div className="jd-drawerSection">
                  <button type="button" className="jd-btn" onClick={() => handleOpenLink(selected)} disabled={!selected.link}>Open posting</button>
                </div>
                <div className="jd-chipRow">{(selected.tags ?? []).map((t) => <Chip key={t} label={t} />)}</div>
              </div>
            ) : <div className="jd-card jd-card--drawer">Select a job</div>}
          </aside>
        </div>
      </section>
    </div>
  );
}

