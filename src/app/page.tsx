import Link from "next/link";
import { Nav } from "@/components/Nav";
import { getActiveAlerts, getLatestRun, getOverview } from "@/lib/demoData";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [overview, latestRun, alerts] = await Promise.all([getOverview(), getLatestRun(), getActiveAlerts()]);
  const totalCapacity = overview.zones.reduce((acc, z) => acc + z.capacityFacings, 0);
  const floorFillRate = totalCapacity === 0 ? 0 : Math.round((overview.totalFloor / totalCapacity) * 100);
  const utilizationTone =
    floorFillRate >= 85
      ? "text-emerald-700 bg-emerald-50 dark:bg-emerald-950/40 dark:text-emerald-300"
      : floorFillRate >= 60
        ? "text-amber-700 bg-amber-50 dark:bg-amber-950/40 dark:text-amber-300"
        : "text-rose-700 bg-rose-50 dark:bg-rose-950/40 dark:text-rose-300";
  return (
    <main className="mx-auto max-w-6xl p-6">
      <h1 className="mb-2 text-3xl font-semibold">Advanced Smart Merchandiser</h1>
      <p className="mb-4 text-zinc-600 dark:text-zinc-300">
        Decision engine to recommend backroom pull and floor placement for sell-through, profit, and brand compliance.
      </p>
      <Nav />
      <section className="grid grid-cols-1 gap-3 md:grid-cols-4">
        <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <p className="text-sm text-zinc-500 dark:text-zinc-400">Backroom Units</p>
          <p className="text-2xl font-semibold">{overview.totalBackroom}</p>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <p className="text-sm text-zinc-500 dark:text-zinc-400">Floor Units</p>
          <p className="text-2xl font-semibold">{overview.totalFloor}</p>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <p className="text-sm text-zinc-500 dark:text-zinc-400">Floor Fill Rate</p>
          <p className="text-2xl font-semibold">{floorFillRate}%</p>
          <span className={`mt-2 inline-block rounded-full px-2 py-1 text-xs font-medium ${utilizationTone}`}>
            {floorFillRate >= 85 ? "Healthy utilization" : floorFillRate >= 60 ? "Watch capacity" : "Underutilized"}
          </span>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <p className="text-sm text-zinc-500 dark:text-zinc-400">Markdown Exposure</p>
          <p className="text-2xl font-semibold">${overview.markdownExposure}</p>
        </div>
      </section>
      <section className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
        <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <p className="text-sm text-zinc-500 dark:text-zinc-400">Latest Workflow Status</p>
          <p className="mt-1 text-lg font-semibold">{latestRun?.status ?? "No run yet"}</p>
          <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-300">
            Confidence: {latestRun ? latestRun.overallConfidence.toFixed(2) : "N/A"}
          </p>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <p className="text-sm text-zinc-500 dark:text-zinc-400">Open Alerts</p>
          <p className="mt-1 text-lg font-semibold">{alerts.length}</p>
          <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-300">
            {alerts[0]?.message ?? "No active alerts. Ready for recommendation compute."}
          </p>
        </div>
      </section>

      <section className="mt-6 grid grid-cols-1 gap-3 md:grid-cols-5">
        {overview.zones.map((zone) => (
          <div key={zone.id} className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
            <p className="font-semibold">{zone.name}</p>
            <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-300">{zone.capacityFacings} facings</p>
          </div>
        ))}
      </section>

      <div className="mt-6">
        <Link
          href="/pull-recommendations"
          className="rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-zinc-900"
        >
          Generate Recommendations
        </Link>
      </div>
    </main>
  );
}
