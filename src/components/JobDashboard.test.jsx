import React from "react";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { JobDashboard } from "./JobDashboard";

const TEST_JOBS = [
  {
    id: "a1",
    company: "Alpha Corp",
    role: "Frontend Engineer",
    location: "Remote",
    status: "Applied",
    priority: "High",
    appliedDate: "2026-04-01",
    updatedAt: "2026-04-01",
    tags: ["React"],
  },
  {
    id: "b1",
    company: "Beta Labs",
    role: "Backend Engineer",
    location: "Austin, TX",
    status: "Interview",
    priority: "Medium",
    appliedDate: "2026-04-02",
    updatedAt: "2026-04-02",
    tags: ["Node"],
  },
];

describe("JobDashboard", () => {
  test("renders jobs and updates details when a row is clicked", async () => {
    const user = userEvent.setup();
    render(<JobDashboard jobs={TEST_JOBS} />);

    expect(screen.getByRole("button", { name: "Alpha Corp" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Beta Labs" })).toBeInTheDocument();
    expect(screen.getAllByText("Frontend Engineer").length).toBeGreaterThan(0);

    await user.click(screen.getByRole("button", { name: "Beta Labs" }));
    expect(screen.getAllByText("Backend Engineer").length).toBeGreaterThan(0);
  });

  test("debounces search before filtering rows", async () => {
    jest.useFakeTimers();
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    render(<JobDashboard jobs={TEST_JOBS} />);
    const searchInput = screen.getByPlaceholderText("Search company, role, location, tags…");

    await user.type(searchInput, "beta");

    expect(screen.getByRole("button", { name: "Alpha Corp" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Beta Labs" })).toBeInTheDocument();

    act(() => {
      jest.advanceTimersByTime(300);
    });

    expect(screen.queryByRole("button", { name: "Alpha Corp" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Beta Labs" })).toBeInTheDocument();

    jest.useRealTimers();
  });
});

