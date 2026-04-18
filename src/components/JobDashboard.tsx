import React, { useMemo, useState } from "react";
import "./JobDashboard.css";

export type JobStatus = "Applied" | "Interview" | "Offer" | "Rejected";
export type JobPriority = "Low" | "Medium" | "High";

export type Job = {
  id: string;
  company: string;
  role: string;
  location: string;
  status: JobStatus;
  priority: JobPriority;
  appliedDate: string; // YYYY-MM-DD
  updatedAt: string; // YYYY-MM-DD
  salaryRange?: string;
  tags?: string[];
  notes?: string;
  link?: string;
};

export type JobDashboardProps = {
  jobs?: Job[];
  onAddJob?: () => void;
  onEditJob?: (job: Job) => void;
  onOpenLink?: (url: string, job: Job) => void;
};

const DEFAULT_JOBS: Job[] = [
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

const STATUSES: JobStatus[] = ["Applied", "Interview", "Offer", "Rejected"];
const PRIORITIES: JobPriority[] = ["Low", "Medium", "High"];

function isJobStatus(v: string): v is JobStatus {
  return (STATUSES as string[]).includes(v);
}

function isJobPriority(v: string): v is JobPriority {
  return (PRIORITIES as string[]).includes(v);
}

function formatDate(iso: string): string {
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "2-digit" });
}

function cmpDateDesc(a: string, b: string) {
  return new Date(b).getTime() - new Date(a).getTime();
}

function badgeToneForStatus(status: JobStatus): "neutral" | "info" | "success" | "danger" {
  switch (status) {
    case "Applied":
      return "neutral";
    case "Interview":
      return "info";
    case "Offer":
      return "success";
    case "Rejected":
      return "danger";
  }
}

function badgeToneForPriority(priority: JobPriority): "neutral" | "warn" | "danger" {
  switch (priority) {
    case "Low":
      return "neutral";
    case "Medium":
      return "warn";
    case "High":
      return "danger";
  }
}

function summarize(jobs: Job[]) {
  const byStatus: Record<JobStatus, number> = { Applied: 0, Interview: 0, Offer: 0, Rejected: 0 };
  for (const j of jobs) byStatus[j.status] += 1;
  return {
    total: jobs.length,
    byStatus,
    active: jobs.length - byStatus.Rejected,
  };
}

function Chip({ label }: { label: string }) {
  return <span className="jd-chip">{label}</span>;
}

function Badge({
  tone,
  children,
}: {
  tone: "neutral" | "info" | "success" | "warn" | "danger";
  children: React.ReactNode;
}) {
  return (
    <span className={`jd-badge jd-badge--${tone}`} aria-label={typeof children === "string" ? children : undefined}>
      {children}
    </span>
  );
}

function IconButton({
  label,
  onClick,
  children,
  variant = "ghost",
}: {
  label: string;
  onClick?: () => void;
  children: React.ReactNode;
  variant?: "ghost" | "solid";
}) {
  return (
    <button type="button" className={`jd-iconBtn jd-iconBtn--${variant}`} aria-label={label} onClick={onClick}>
      {children}
    </button>
  );
}

function StatusPill({
  value,
  onChange,
}: {
  value: JobStatus;
  onChange: (v: JobStatus) => void;
}) {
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

export function JobDashboard({ jobs = DEFAULT_JOBS, onAddJob, onEditJob, onOpenLink }: JobDashboardProps) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<JobStatus | "All">("All");
  const [priority, setPriority] = useState<JobPriority | "All">("All");
  const [sort, setSort] = useState<"updatedAt" | "appliedDate">("updatedAt");
  const [selectedId, setSelectedId] = useState<string | null>(jobs[0]?.id ?? null);

  const stats = useMemo(() => summarize(jobs), [jobs]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return jobs
      .filter((j) => {
        if (status !== "All" && j.status !== status) return false;
        if (priority !== "All" && j.priority !== priority) return false;
        if (!q) return true;
        const hay = `${j.company} ${j.role} ${j.location} ${(j.tags ?? []).join(" ")} ${j.status} ${j.priority}`.toLowerCase();
        return hay.includes(q);
      })
      .slice()
      .sort((a, b) => cmpDateDesc(a[sort], b[sort]));
  }, [jobs, priority, query, sort, status]);

  const selected = useMemo(() => filtered.find((j) => j.id === selectedId) ?? filtered[0] ?? null, [filtered, selectedId]);

  const trendText = useMemo(() => {
    const interviews = stats.byStatus.Interview;
    const offers = stats.byStatus.Offer;
    if (offers > 0) return "Momentum is strong — keep negotiating.";
    if (interviews > 0) return "Interviews in flight — prep your loops.";
    if (stats.total > 0) return "Time to follow up and apply to a few more.";
    return "Add your first application to get started.";
  }, [stats.byStatus.Interview, stats.byStatus.Offer, stats.total]);

  function handleRowClick(id: string) {
    setSelectedId(id);
  }

  function handleOpenLink(job: Job) {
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
          <button type="button" className="jd-btn jd-btn--primary" onClick={onAddJob}>
            + Add job
          </button>
          <IconButton label="Notifications">
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
              <path
                d="M12 22a2.4 2.4 0 0 0 2.3-1.8h-4.6A2.4 2.4 0 0 0 12 22Zm7-6V11a7 7 0 0 0-5.2-6.7V3a1.8 1.8 0 0 0-3.6 0v1.3A7 7 0 0 0 5 11v5l-1.6 1.6a1 1 0 0 0 .7 1.7h15.8a1 1 0 0 0 .7-1.7L19 16Z"
                fill="currentColor"
              />
            </svg>
          </IconButton>
          <IconButton label="Settings">
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
              <path
                d="M19.4 13a7.8 7.8 0 0 0 0-2l2-1.5a.9.9 0 0 0 .2-1.2l-1.9-3.2a.9.9 0 0 0-1.1-.4l-2.3.9a8.5 8.5 0 0 0-1.7-1l-.3-2.4a.9.9 0 0 0-.9-.8H9.6a.9.9 0 0 0-.9.8l-.3 2.4a8.5 8.5 0 0 0-1.7 1l-2.3-.9a.9.9 0 0 0-1.1.4L1.4 8.3a.9.9 0 0 0 .2 1.2l2 1.5a7.8 7.8 0 0 0 0 2l-2 1.5a.9.9 0 0 0-.2 1.2l1.9 3.2a.9.9 0 0 0 1.1.4l2.3-.9a8.5 8.5 0 0 0 1.7 1l.3 2.4a.9.9 0 0 0 .9.8h3.8a.9.9 0 0 0 .9-.8l.3-2.4a8.5 8.5 0 0 0 1.7-1l2.3.9a.9.9 0 0 0 1.1-.4l1.9-3.2a.9.9 0 0 0-.2-1.2l-2-1.5ZM12 15.8A3.8 3.8 0 1 1 12 8a3.8 3.8 0 0 1 0 7.6Z"
                fill="currentColor"
              />
            </svg>
          </IconButton>
        </div>
      </header>

      <section className="jd-metrics" aria-label="Summary metrics">
        <div className="jd-card jd-card--metric">
          <div className="jd-metricLabel">Total</div>
          <div className="jd-metricValue">{stats.total}</div>
          <div className="jd-metricHint">All tracked roles</div>
        </div>
        <div className="jd-card jd-card--metric">
          <div className="jd-metricLabel">Active</div>
          <div className="jd-metricValue">{stats.active}</div>
          <div className="jd-metricHint">Excluding rejected</div>
        </div>
        <div className="jd-card jd-card--metric">
          <div className="jd-metricLabel">Interviews</div>
          <div className="jd-metricValue">{stats.byStatus.Interview}</div>
          <div className="jd-metricHint">In progress</div>
        </div>
        <div className="jd-card jd-card--metric">
          <div className="jd-metricLabel">Offers</div>
          <div className="jd-metricValue">{stats.byStatus.Offer}</div>
          <div className="jd-metricHint">Ready to negotiate</div>
        </div>
      </section>

      <section className="jd-panel">
        <div className="jd-toolbar">
          <div className="jd-search">
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
              <path
                d="M10.5 18a7.5 7.5 0 1 1 6-12 7.5 7.5 0 0 1-6 12Zm0-2a5.5 5.5 0 1 0 0-11 5.5 5.5 0 0 0 0 11Zm8.9 3.3-4.1-4.1 1.4-1.4 4.1 4.1a1 1 0 0 1-1.4 1.4Z"
                fill="currentColor"
              />
            </svg>
            <input
              className="jd-input"
              placeholder="Search company, role, location, tags…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>

          <div className="jd-filters">
            <div className="jd-filter">
              <span className="jd-filterLabel">Status</span>
              <select
                className="jd-select"
                value={status}
                onChange={(e) => setStatus(e.target.value === "All" ? "All" : isJobStatus(e.target.value) ? e.target.value : "All")}
              >
                <option value="All">All</option>
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div className="jd-filter">
              <span className="jd-filterLabel">Priority</span>
              <select
                className="jd-select"
                value={priority}
                onChange={(e) =>
                  setPriority(e.target.value === "All" ? "All" : isJobPriority(e.target.value) ? e.target.value : "All")
                }
              >
                <option value="All">All</option>
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            <div className="jd-filter">
              <span className="jd-filterLabel">Sort</span>
              <select className="jd-select" value={sort} onChange={(e) => setSort(e.target.value as typeof sort)}>
                <option value="updatedAt">Recently updated</option>
                <option value="appliedDate">Recently applied</option>
              </select>
            </div>
          </div>
        </div>

        <div className="jd-content">
          <div className="jd-tableWrap" role="region" aria-label="Jobs list">
            <table className="jd-table">
              <thead>
                <tr>
                  <th>Company</th>
                  <th>Role</th>
                  <th className="jd-hideSm">Location</th>
                  <th>Status</th>
                  <th className="jd-hideMd">Priority</th>
                  <th className="jd-hideMd">Updated</th>
                  <th className="jd-colActions" aria-label="Row actions" />
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={7}>
                      <div className="jd-empty">
                        <div className="jd-emptyTitle">No matches</div>
                        <div className="jd-emptyHint">Try clearing filters or broadening your search.</div>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filtered.map((j) => {
                    const isSelected = selected?.id === j.id;
                    return (
                      <tr key={j.id} className={isSelected ? "jd-row jd-row--selected" : "jd-row"}>
                        <td>
                          <button type="button" className="jd-rowLink" onClick={() => handleRowClick(j.id)}>
                            {j.company}
                          </button>
                        </td>
                        <td>{j.role}</td>
                        <td className="jd-hideSm">{j.location}</td>
                        <td>
                          <Badge tone={badgeToneForStatus(j.status)}>{j.status}</Badge>
                        </td>
                        <td className="jd-hideMd">
                          <Badge tone={badgeToneForPriority(j.priority)}>{j.priority}</Badge>
                        </td>
                        <td className="jd-hideMd">
                          <span className="jd-subtle">{formatDate(j.updatedAt)}</span>
                        </td>
                        <td className="jd-rowActions">
                          <IconButton label="View details" onClick={() => handleRowClick(j.id)} variant="ghost">
                            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                              <path
                                d="M12 5c5.5 0 10 7 10 7s-4.5 7-10 7S2 12 2 12s4.5-7 10-7Zm0 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z"
                                fill="currentColor"
                              />
                            </svg>
                          </IconButton>
                          <IconButton label="Edit" onClick={() => (onEditJob ? onEditJob(j) : undefined)} variant="ghost">
                            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                              <path
                                d="M4 17.3V20h2.7l8-8-2.7-2.7-8 8ZM20.7 7.3a1 1 0 0 0 0-1.4L18.1 3.3a1 1 0 0 0-1.4 0l-1.9 1.9L18.8 9l1.9-1.7Z"
                                fill="currentColor"
                              />
                            </svg>
                          </IconButton>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <aside className="jd-drawer" aria-label="Selected job details">
            {selected ? (
              <div className="jd-card jd-card--drawer">
                <div className="jd-drawerHeader">
                  <div className="jd-drawerTitle">
                    <div className="jd-drawerCompany">{selected.company}</div>
                    <div className="jd-drawerRole">{selected.role}</div>
                  </div>
                  <div className="jd-drawerBadges">
                    <Badge tone={badgeToneForStatus(selected.status)}>{selected.status}</Badge>
                    <Badge tone={badgeToneForPriority(selected.priority)}>{selected.priority}</Badge>
                  </div>
                </div>

                <div className="jd-drawerMeta">
                  <div className="jd-metaRow">
                    <span className="jd-metaLabel">Location</span>
                    <span className="jd-metaValue">{selected.location}</span>
                  </div>
                  <div className="jd-metaRow">
                    <span className="jd-metaLabel">Applied</span>
                    <span className="jd-metaValue">{formatDate(selected.appliedDate)}</span>
                  </div>
                  <div className="jd-metaRow">
                    <span className="jd-metaLabel">Updated</span>
                    <span className="jd-metaValue">{formatDate(selected.updatedAt)}</span>
                  </div>
                  <div className="jd-metaRow">
                    <span className="jd-metaLabel">Comp</span>
                    <span className="jd-metaValue">{selected.salaryRange ?? "—"}</span>
                  </div>
                </div>

                <div className="jd-drawerSection">
                  <div className="jd-sectionTitle">Quick actions</div>
                  <div className="jd-drawerActions">
                    <button type="button" className="jd-btn" onClick={() => (onEditJob ? onEditJob(selected) : undefined)}>
                      Edit
                    </button>
                    <button type="button" className="jd-btn" onClick={() => handleOpenLink(selected)} disabled={!selected.link}>
                      Open posting
                    </button>
                  </div>
                </div>

                <div className="jd-drawerSection">
                  <div className="jd-sectionTitle">Status</div>
                  <StatusPill value={selected.status} onChange={() => {}} />
                </div>

                <div className="jd-drawerSection">
                  <div className="jd-sectionTitle">Tags</div>
                  <div className="jd-chipRow">
                    {(selected.tags ?? []).length > 0 ? (selected.tags ?? []).map((t) => <Chip key={t} label={t} />) : (
                      <span className="jd-subtle">No tags</span>
                    )}
                  </div>
                </div>

                <div className="jd-drawerSection">
                  <div className="jd-sectionTitle">Notes</div>
                  <div className="jd-notes">{selected.notes ?? "—"}</div>
                </div>
              </div>
            ) : (
              <div className="jd-card jd-card--drawer">
                <div className="jd-empty">
                  <div className="jd-emptyTitle">Select a job</div>
                  <div className="jd-emptyHint">Pick a row from the table to see details here.</div>
                </div>
              </div>
            )}
          </aside>
        </div>
      </section>
    </div>
  );
}

