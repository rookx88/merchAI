import Link from "next/link";
import { PullListTable } from "@/components/PullListTable";
import { PickPathView } from "@/components/PickPathView";
import { StaffingPanel } from "@/components/StaffingPanel";
import { WorkflowActionPanel } from "@/components/WorkflowActionPanel";
import { Nav } from "@/components/Nav";
import { computeRecommendations } from "@/lib/engine/service";

export const dynamic = "force-dynamic";

export default async function PullRecommendationsPage() {
  const result = await computeRecommendations({
    storeId: "STORE-001",
    preset: "Balanced",
    storeStatus: "YELLOW",
    targetDaysCover: 7,
    enforceVariety: true,
    enforceCannibalization: true,
  });

  const items = result.items
    .filter((item) => item.pullUnits > 0)
    .slice(0, 30)
    .map((item, index) => ({
      skuCode: item.skuCode,
      pullUnits: item.pullUnits,
      priority: index + 1,
      targetZones: [item.zoneId],
      confidenceScore: item.confidenceScore,
    }));

  return (
    <main className="mx-auto max-w-6xl p-6">
      <h1 className="mb-2 text-2xl font-semibold">Backroom → Pull Recommendations</h1>
      <p className="mb-4 text-zinc-600 dark:text-zinc-300">Ranked SKUs to pull now based on MerchScore and constraints.</p>
      <Nav />
      <div className="mb-4 grid grid-cols-1 gap-3 md:grid-cols-3">
        <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <p className="text-sm text-zinc-500 dark:text-zinc-400">Run ID</p>
          <p className="mt-1 font-mono text-sm">{result.runId}</p>
          <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-300">Status: {result.status}</p>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <p className="text-sm text-zinc-500 dark:text-zinc-400">Candidate Blocks</p>
          <p className="mt-1 text-lg font-semibold">{result.blockedCandidates}</p>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <p className="text-sm text-zinc-500 dark:text-zinc-400">Run Confidence</p>
          <p className="mt-1 text-lg font-semibold">{result.overallConfidence.toFixed(2)}</p>
          <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-300">Objective: {result.objectiveScore}</p>
        </div>
      </div>
      <PullListTable items={items} />
      {result.staffing ? (
        <div className="mt-4">
          <StaffingPanel staffing={result.staffing} />
        </div>
      ) : null}
      <div className="mt-4">
        <WorkflowActionPanel runId={result.runId} initialStatus={result.status} />
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Link
          href="/placement-plan"
          className="rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-zinc-900"
        >
          View Placement Plan
        </Link>
        <Link
          href="/staffing"
          className="rounded-lg border border-zinc-300 px-4 py-2.5 text-sm font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
        >
          View Staffing Timeline
        </Link>
        <a
          href={`/api/v1/recommendations/${result.runId}/export`}
          className="rounded-lg border border-zinc-300 px-4 py-2.5 text-sm font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
        >
          Export Action Sheet
        </a>
        <span className="text-xs text-zinc-500 dark:text-zinc-400">Export requires published workflow status.</span>
      </div>
      <div className="mt-4">
        <PickPathView
          items={items.map((item) => ({
            skuCode: item.skuCode,
            pullUnits: item.pullUnits,
            targetZone: item.targetZones[0] ?? "Unknown",
          }))}
        />
      </div>
    </main>
  );
}

