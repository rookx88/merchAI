import { Nav } from "@/components/Nav";
import { ScenarioComparisonTable } from "@/components/ScenarioComparisonTable";
import { SummaryGenerator } from "@/components/SummaryGenerator";
import { getBacktestingSnapshot, getOrComputeRun, getScenarioRows } from "@/lib/demoData";

export const dynamic = "force-dynamic";

export default async function ScenariosPage() {
  const [rows, latestRun, backtesting] = await Promise.all([getScenarioRows(), getOrComputeRun(), getBacktestingSnapshot()]);
  const bestProfit = [...rows].sort((a, b) => b.projectedGrossProfit - a.projectedGrossProfit)[0];
  const bestUnits = [...rows].sort((a, b) => b.projectedUnits - a.projectedUnits)[0];
  const lowestRisk = [...rows].sort((a, b) => a.markdownRiskExposure - b.markdownRiskExposure)[0];

  return (
    <main className="mx-auto max-w-6xl p-6">
      <h1 className="mb-2 text-2xl font-semibold">Scenario Simulator</h1>
      <p className="mb-4 text-zinc-600 dark:text-zinc-300">Compare Balanced, Profit Max, and Brand Max over 7-day projection.</p>
      <Nav />
      <div className="mb-4 grid grid-cols-1 gap-3 md:grid-cols-3">
        <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <p className="text-sm text-zinc-500 dark:text-zinc-400">Best Profit Scenario</p>
          <p className="mt-1 text-lg font-semibold">{bestProfit.scenario}</p>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <p className="text-sm text-zinc-500 dark:text-zinc-400">Best Units Scenario</p>
          <p className="mt-1 text-lg font-semibold">{bestUnits.scenario}</p>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <p className="text-sm text-zinc-500 dark:text-zinc-400">Lowest Markdown Exposure</p>
          <p className="mt-1 text-lg font-semibold">{lowestRisk.scenario}</p>
        </div>
      </div>
      <ScenarioComparisonTable rows={rows} />
      <div className="mt-4">
        <SummaryGenerator runId={latestRun?.id} />
      </div>
      <section className="mt-4 rounded-xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <h3 className="text-sm font-semibold">Backtesting Run Diff</h3>
        <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-300">Compares latest run objective/confidence against recent runs.</p>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-xs uppercase tracking-wide text-zinc-500 dark:text-zinc-300">
              <tr>
                <th className="py-1">Compared Run</th>
                <th className="py-1">Objective Δ</th>
                <th className="py-1">Confidence Δ</th>
                <th className="py-1">Gross Profit Δ</th>
              </tr>
            </thead>
            <tbody>
              {backtesting.deltas.slice(0, 3).map((delta) => (
                <tr key={delta.againstRunId} className="border-t border-zinc-100 dark:border-zinc-800">
                  <td className="py-1">{delta.againstRunId}</td>
                  <td className="py-1">{delta.objectiveDelta}</td>
                  <td className="py-1">{delta.confidenceDelta}</td>
                  <td className="py-1">${delta.grossProfitDelta.toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <p className="mt-4 rounded-xl border border-zinc-200 bg-white p-4 text-sm text-zinc-700 shadow-sm dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300">
        {bestProfit.scenario} leads gross profit, {bestUnits.scenario} drives the highest projected units, and{" "}
        {lowestRisk.scenario} minimizes markdown risk exposure.
      </p>
    </main>
  );
}

