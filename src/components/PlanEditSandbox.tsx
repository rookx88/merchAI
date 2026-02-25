"use client";

import { useState } from "react";

type SandboxEdit = { zoneId: string; skuId: string; facings: number };

export function PlanEditSandbox({
  runId,
  sampleZoneId,
  sampleSkuId,
}: {
  runId: string;
  sampleZoneId: string;
  sampleSkuId: string;
}) {
  const [zoneId, setZoneId] = useState(sampleZoneId);
  const [skuId, setSkuId] = useState(sampleSkuId);
  const [facings, setFacings] = useState(2);
  const [result, setResult] = useState<null | {
    isValid: boolean;
    violationCount: number;
    projectedImpactScore: number;
  }>(null);
  const [error, setError] = useState<string>("");

  async function validateEdits(editRows: SandboxEdit[]) {
    setError("");
    const response = await fetch("/api/v1/plan/validate-edits", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-user-role": "Manager",
      },
      body: JSON.stringify({
        runId,
        edits: editRows,
      }),
    });
    const payload = await response.json();
    if (!response.ok) {
      setError(payload.error ?? "Validation failed");
      return;
    }
    setResult({
      isValid: payload.isValid,
      violationCount: payload.violationCount,
      projectedImpactScore: payload.projectedImpactScore,
    });
  }

  return (
    <section className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
      <h3 className="text-sm font-semibold">Plan Edit Sandbox</h3>
      <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-300">
        Try manual facings edits and validate impacts before publishing.
      </p>
      <div className="mt-3 grid grid-cols-1 gap-2 md:grid-cols-3">
        <input
          value={zoneId}
          onChange={(event) => setZoneId(event.target.value)}
          className="rounded border border-zinc-300 bg-white px-2 py-1.5 text-sm dark:border-zinc-700 dark:bg-zinc-900"
          placeholder="Zone ID"
          aria-label="Zone ID"
        />
        <input
          value={skuId}
          onChange={(event) => setSkuId(event.target.value)}
          className="rounded border border-zinc-300 bg-white px-2 py-1.5 text-sm dark:border-zinc-700 dark:bg-zinc-900"
          placeholder="SKU ID"
          aria-label="SKU ID"
        />
        <input
          type="number"
          value={facings}
          min={0}
          onChange={(event) => setFacings(Number(event.target.value))}
          className="rounded border border-zinc-300 bg-white px-2 py-1.5 text-sm dark:border-zinc-700 dark:bg-zinc-900"
          placeholder="Facings"
          aria-label="Facings"
        />
      </div>
      <button
        type="button"
        onClick={() => validateEdits([{ zoneId, skuId, facings }])}
        className="mt-3 rounded bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-indigo-500"
      >
        Validate Edit
      </button>
      {error ? <p className="mt-2 text-xs text-rose-600 dark:text-rose-300">{error}</p> : null}
      {result ? (
        <div className="mt-3 rounded-lg border border-zinc-200 bg-zinc-50 p-3 text-sm dark:border-zinc-700 dark:bg-zinc-800">
          <p>
            Valid: <strong>{result.isValid ? "Yes" : "No"}</strong>
          </p>
          <p>Violations: {result.violationCount}</p>
          <p>Projected impact score: {result.projectedImpactScore}</p>
        </div>
      ) : null}
    </section>
  );
}

