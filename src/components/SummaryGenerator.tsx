"use client";

import { useState } from "react";

export function SummaryGenerator({ runId }: { runId?: string }) {
  const [summary, setSummary] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function generate() {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/v1/summary/generate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-user-role": "Associate",
        },
        body: JSON.stringify({ runId }),
      });
      const payload = await response.json();
      if (!response.ok) {
        setError(payload.error ?? "Failed to generate summary");
      } else {
        setSummary(payload.summary ?? []);
      }
    } catch {
      setError("Failed to generate summary");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold">Executive Summary</h3>
        <button
          type="button"
          onClick={generate}
          disabled={loading}
          className="rounded bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? "Generating..." : "Generate"}
        </button>
      </div>
      {error ? <p className="mt-2 text-xs text-rose-600 dark:text-rose-300">{error}</p> : null}
      {summary.length > 0 ? (
        <ul className="mt-3 space-y-1 text-sm text-zinc-700 dark:text-zinc-200">
          {summary.map((line, index) => (
            <li key={`${line}-${index}`}>- {line}</li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-xs text-zinc-600 dark:text-zinc-300">Generate a short narrative for stakeholder readout.</p>
      )}
    </section>
  );
}

