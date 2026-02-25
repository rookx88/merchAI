"use client";

import { useMemo, useState } from "react";

type WorkflowStatus = "DRAFT" | "REVIEW" | "PUBLISHED";
type DemoRole = "Associate" | "Manager" | "Admin";

export function WorkflowActionPanel({
  runId,
  initialStatus,
}: {
  runId: string;
  initialStatus: WorkflowStatus;
}) {
  const [role, setRole] = useState<DemoRole>("Manager");
  const [status, setStatus] = useState<WorkflowStatus>(initialStatus);
  const [message, setMessage] = useState("");
  const [busyAction, setBusyAction] = useState<string>("");

  const headers = useMemo(
    () => ({
      "Content-Type": "application/json",
      "x-user-role": role,
      "x-user-email": `${role.toLowerCase()}@store.local`,
      "x-user-name": `Demo ${role}`,
    }),
    [role],
  );

  const roleHint =
    role === "Associate"
      ? "Associate: can submit for review and export, but cannot approve/publish."
      : role === "Manager"
        ? "Manager: can submit, approve, publish, and export."
        : "Admin: full access including ingest and workflow actions.";

  async function callWorkflow(endpoint: string, body?: Record<string, unknown>) {
    setBusyAction(endpoint);
    setMessage("");
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers,
        body: body ? JSON.stringify(body) : undefined,
      });
      const payload = await response.json();
      if (!response.ok) {
        setMessage(payload.error ?? "Request failed.");
        return;
      }
      if (payload.status === "DRAFT" || payload.status === "REVIEW" || payload.status === "PUBLISHED") {
        setStatus(payload.status);
      }
      setMessage("Workflow action completed.");
    } catch {
      setMessage("Workflow request failed.");
    } finally {
      setBusyAction("");
    }
  }

  async function submitForReview() {
    await callWorkflow(`/api/v1/recommendations/${runId}/submit-review`);
  }

  async function approve() {
    await callWorkflow(`/api/v1/recommendations/${runId}/approve`, { comments: "Approved in demo workflow panel." });
  }

  async function publish() {
    await callWorkflow(`/api/v1/recommendations/${runId}/publish`);
  }

  async function exportActionSheet() {
    setBusyAction("export");
    setMessage("");
    try {
      const response = await fetch(`/api/v1/recommendations/${runId}/export`, {
        method: "GET",
        headers: {
          "x-user-role": role,
        },
      });
      const payload = await response.json();
      if (!response.ok) {
        setMessage(payload.error ?? "Export failed.");
        return;
      }
      setMessage(`Export ready with ${payload.rows?.length ?? 0} rows.`);
    } catch {
      setMessage("Export request failed.");
    } finally {
      setBusyAction("");
    }
  }

  return (
    <section className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold">Workflow Actions</h3>
          <p className="text-xs text-zinc-600 dark:text-zinc-300">
            Simulate role-based transitions for run <span className="font-mono">{runId}</span>.
          </p>
        </div>
        <span className="rounded-full bg-zinc-100 px-2 py-1 text-xs font-medium dark:bg-zinc-800">Status: {status}</span>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <label className="text-xs text-zinc-600 dark:text-zinc-300" htmlFor="role-select">
          Role
        </label>
        <select
          id="role-select"
          value={role}
          onChange={(event) => setRole(event.target.value as DemoRole)}
          className="rounded border border-zinc-300 bg-white px-2 py-1 text-sm dark:border-zinc-700 dark:bg-zinc-900"
        >
          <option value="Associate">Associate</option>
          <option value="Manager">Manager</option>
          <option value="Admin">Admin</option>
        </select>
      </div>
      <p className="mt-2 text-xs text-zinc-600 dark:text-zinc-300">Current role: {role}. {roleHint}</p>

      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={submitForReview}
          disabled={busyAction.length > 0}
          className="rounded bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-indigo-500 disabled:opacity-60"
        >
          Submit Review
        </button>
        <button
          type="button"
          onClick={approve}
          disabled={busyAction.length > 0}
          className="rounded border border-zinc-300 px-3 py-1.5 text-sm font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800 disabled:opacity-60"
        >
          Approve
        </button>
        <button
          type="button"
          onClick={publish}
          disabled={busyAction.length > 0}
          className="rounded border border-zinc-300 px-3 py-1.5 text-sm font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800 disabled:opacity-60"
        >
          Publish
        </button>
        <button
          type="button"
          onClick={exportActionSheet}
          disabled={busyAction.length > 0}
          className="rounded border border-zinc-300 px-3 py-1.5 text-sm font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800 disabled:opacity-60"
        >
          Export
        </button>
      </div>

      {message ? <p className="mt-3 text-xs text-zinc-700 dark:text-zinc-200">{message}</p> : null}
    </section>
  );
}

