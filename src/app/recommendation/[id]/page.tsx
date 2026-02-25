import { notFound } from "next/navigation";
import { ExplainabilityPanel } from "@/components/ExplainabilityPanel";
import { Nav } from "@/components/Nav";
import { WorkflowActionPanel } from "@/components/WorkflowActionPanel";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

export default async function RecommendationDetailPage({ params }: Props) {
  const { id } = await params;
  const item = await prisma.recommendationItem.findUnique({
    where: { id },
    include: { sku: true, zone: true, run: true },
  });
  if (!item) notFound();

  const explainability = item.explainabilityJson as {
    topDrivers: Array<{ driver: string; impact: number; detail: string }>;
    penaltyBreakdown?: { saturationPenalty: number; cannibalizationPenalty: number; campaignBoost: number };
    constraintsChecked: Record<string, boolean>;
    zoneChoiceReason: string;
    tradeoffNote: string;
    reasonCodes: string[];
  };

  return (
    <main className="mx-auto max-w-4xl p-6">
      <h1 className="mb-2 text-2xl font-semibold">Recommendation Details</h1>
      <p className="mb-4 text-zinc-600 dark:text-zinc-300">
        SKU {item.sku.skuCode} in {item.zone.name} · Run {item.runId}
      </p>
      <Nav />
      <div className="mb-4 grid grid-cols-2 gap-3 rounded-xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <div className="rounded-lg bg-zinc-50 p-3 dark:bg-zinc-800">
          <p className="text-xs uppercase tracking-wide text-zinc-500 dark:text-zinc-400">Recommended Facings</p>
          <p className="mt-1 text-lg font-semibold">{item.recommendedFacings}</p>
        </div>
        <div className="rounded-lg bg-zinc-50 p-3 dark:bg-zinc-800">
          <p className="text-xs uppercase tracking-wide text-zinc-500 dark:text-zinc-400">Pull Units</p>
          <p className="mt-1 text-lg font-semibold">{item.pullUnits}</p>
        </div>
        <div className="rounded-lg bg-zinc-50 p-3 dark:bg-zinc-800">
          <p className="text-xs uppercase tracking-wide text-zinc-500 dark:text-zinc-400">Merch Score</p>
          <p className="mt-1 text-lg font-semibold">{item.merchScore}</p>
        </div>
        <div className="rounded-lg bg-zinc-50 p-3 dark:bg-zinc-800">
          <p className="text-xs uppercase tracking-wide text-zinc-500 dark:text-zinc-400">Zone Utility</p>
          <p className="mt-1 text-lg font-semibold">{item.zoneUtilityScore}</p>
        </div>
        <div className="rounded-lg bg-zinc-50 p-3 dark:bg-zinc-800">
          <p className="text-xs uppercase tracking-wide text-zinc-500 dark:text-zinc-400">Confidence</p>
          <p className="mt-1 text-lg font-semibold">{item.confidenceScore.toFixed(2)}</p>
        </div>
        <div className="rounded-lg bg-zinc-50 p-3 dark:bg-zinc-800">
          <p className="text-xs uppercase tracking-wide text-zinc-500 dark:text-zinc-400">Run Status</p>
          <p className="mt-1 text-lg font-semibold">{item.run.status}</p>
        </div>
      </div>
      <div className="mb-4">
        <WorkflowActionPanel runId={item.runId} initialStatus={item.run.status} />
      </div>
      <ExplainabilityPanel data={explainability} />
    </main>
  );
}

