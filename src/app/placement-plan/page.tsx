import Link from "next/link";
import { Nav } from "@/components/Nav";
import { ZoneCard } from "@/components/ZoneCard";
import { PlanEditSandbox } from "@/components/PlanEditSandbox";
import { getOrComputeRun } from "@/lib/demoData";

export const dynamic = "force-dynamic";

export default async function PlacementPlanPage() {
  const run = await getOrComputeRun();
  const grouped = new Map<string, { zone: string; capacity: number; allocations: Array<{ skuCode: string; facings: number }> }>();
  for (const item of run?.items ?? []) {
    const key = item.zone.id;
    const existing = grouped.get(key) ?? { zone: item.zone.name, capacity: item.zone.capacityFacings, allocations: [] };
    existing.allocations.push({ skuCode: item.sku.skuCode, facings: item.recommendedFacings });
    grouped.set(key, existing);
  }

  return (
    <main className="mx-auto max-w-6xl p-6">
      <h1 className="mb-2 text-2xl font-semibold">Placement Plan</h1>
      <p className="mb-4 text-zinc-600 dark:text-zinc-300">Zone cards with item chips and capacity usage.</p>
      <Nav />
      <div className="mb-4 rounded-xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <p className="text-sm text-zinc-600 dark:text-zinc-300">
          Each card shows assigned facings and remaining zone capacity. Capacity and brand constraints were enforced in optimization.
        </p>
      </div>
      <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {Array.from(grouped.entries()).map(([zoneId, data]) => (
          <ZoneCard
            key={zoneId}
            zone={data.zone}
            capacity={data.capacity}
            usedFacings={data.allocations.reduce((acc, cur) => acc + cur.facings, 0)}
            allocations={data.allocations}
          />
        ))}
      </section>
      {run?.items?.[0] ? (
        <div className="mt-4">
          <PlanEditSandbox runId={run.id} sampleZoneId={run.items[0].zoneId} sampleSkuId={run.items[0].skuId} />
        </div>
      ) : null}
      <div className="mt-6">
        <Link
          href="/scenarios"
          className="rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-zinc-900"
        >
          Compare Scenarios
        </Link>
      </div>
    </main>
  );
}

