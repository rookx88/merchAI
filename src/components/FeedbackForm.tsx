"use client";

import { useState } from "react";

export function FeedbackForm() {
  const [runId, setRunId] = useState("");
  const [skuCode, setSkuCode] = useState("");
  const [zone, setZone] = useState("Z1");
  const [executed, setExecuted] = useState(true);
  const [notExecutedReason, setNotExecutedReason] = useState("");
  const [outcome2472h, setOutcome2472h] = useState("steady");
  const [message, setMessage] = useState("");
  const [replanMessage, setReplanMessage] = useState("");
  const inputClass =
    "mt-1 w-full rounded-lg border border-zinc-300 bg-white p-2.5 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:focus-visible:ring-offset-zinc-900";

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const response = await fetch("/api/v1/feedback/execution", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-user-role": "Associate" },
      body: JSON.stringify({
        runId,
        entries: [{ skuCode, zone, executed, notExecutedReason, outcome2472h }],
      }),
    });
    const json = (await response.json()) as { savedEntries?: number; error?: string };
    if (response.ok) {
      setMessage(`Saved ${json.savedEntries ?? 0} feedback entries.`);
      setReplanMessage("");
    } else {
      setMessage(json.error ?? "Failed to submit feedback");
    }
  }

  async function handleReplan() {
    if (!runId) {
      setReplanMessage("Enter a run ID before requesting a replan.");
      return;
    }
    const response = await fetch("/api/v1/recommendations/replan", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-user-role": "Associate" },
      body: JSON.stringify({
        runId,
        storeId: "STORE-001",
        preset: "Balanced",
        targetDaysCover: 7,
      }),
    });
    const json = (await response.json()) as { variants?: Array<{ id: string; objectiveScore: number }>; error?: string };
    if (response.ok) {
      setReplanMessage(
        `Generated ${json.variants?.length ?? 0} alternatives. Top score: ${json.variants?.[0]?.objectiveScore ?? "n/a"}.`,
      );
    } else {
      setReplanMessage(json.error ?? "Failed to generate replan alternatives");
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-4 rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900"
    >
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <label className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
          Run ID
          <input className={inputClass} placeholder="RUN-2026-..." value={runId} onChange={(e) => setRunId(e.target.value)} required />
        </label>
        <label className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
          SKU Code
          <input className={inputClass} placeholder="SNK-004" value={skuCode} onChange={(e) => setSkuCode(e.target.value)} required />
        </label>
        <label className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
          Zone
          <input className={inputClass} value={zone} onChange={(e) => setZone(e.target.value)} required />
        </label>
        <label className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
          Executed
          <select className={inputClass} value={executed ? "yes" : "no"} onChange={(e) => setExecuted(e.target.value === "yes")}>
            <option value="yes">Yes</option>
            <option value="no">No</option>
          </select>
        </label>
        <label className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
          24-72h Outcome
          <select className={inputClass} value={outcome2472h} onChange={(e) => setOutcome2472h(e.target.value)}>
            <option value="sold_fast">Sold Fast</option>
            <option value="steady">Steady</option>
            <option value="didnt_move">Didnt Move</option>
          </select>
        </label>
        {!executed ? (
          <label className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
            Not Executed Reason
            <input className={inputClass} placeholder="zone_full / no_time / item_missing" value={notExecutedReason} onChange={(e) => setNotExecutedReason(e.target.value)} />
          </label>
        ) : null}
      </div>
      <div className="flex flex-wrap gap-2">
        <button
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-zinc-900"
          type="submit"
        >
          Submit Feedback
        </button>
        <button
          className="rounded-lg border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
          type="button"
          onClick={handleReplan}
        >
          Replan Alternatives
        </button>
      </div>
      {message ? (
        <p className="text-sm text-zinc-700 dark:text-zinc-300" role="status">
          {message}
        </p>
      ) : null}
      {replanMessage ? (
        <p className="text-sm text-zinc-700 dark:text-zinc-300" role="status">
          {replanMessage}
        </p>
      ) : null}
    </form>
  );
}

