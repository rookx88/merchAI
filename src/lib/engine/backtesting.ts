import { prisma } from "@/lib/prisma";

type RunProjection = {
  runId: string;
  createdAt: Date;
  objectiveScore: number;
  overallConfidence: number;
  blockedCandidates: number;
  inputHash: string;
  algorithmVersion: string;
  itemCount: number;
  projectedUnits: number;
  projectedRevenue: number;
  projectedGrossProfit: number;
};

function summarizeRun(run: {
  id: string;
  createdAt: Date;
  objectiveScore: number;
  overallConfidence: number;
  constraintsViolations: number;
  inputHash: string;
  algorithmVersion: string;
  items: Array<{
    pullUnits: number;
    sku: { price: number; contributionMarginPerUnit: number };
  }>;
}): RunProjection {
  const projectedUnits = run.items.reduce((sum, item) => sum + item.pullUnits, 0);
  const projectedRevenue = run.items.reduce((sum, item) => sum + item.pullUnits * item.sku.price, 0);
  const projectedGrossProfit = run.items.reduce(
    (sum, item) => sum + item.pullUnits * item.sku.contributionMarginPerUnit,
    0,
  );

  return {
    runId: run.id,
    createdAt: run.createdAt,
    objectiveScore: run.objectiveScore,
    overallConfidence: run.overallConfidence,
    blockedCandidates: run.constraintsViolations,
    inputHash: run.inputHash,
    algorithmVersion: run.algorithmVersion,
    itemCount: run.items.length,
    projectedUnits,
    projectedRevenue: Number(projectedRevenue.toFixed(2)),
    projectedGrossProfit: Number(projectedGrossProfit.toFixed(2)),
  };
}

export async function compareRecentRuns(limit = 6) {
  const runs = await prisma.recommendationRun.findMany({
    orderBy: { createdAt: "desc" },
    take: limit,
    include: {
      items: {
        include: { sku: true },
      },
    },
  });

  if (runs.length === 0) {
    return { runs: [], deltas: [] };
  }

  const summaries = runs.map(summarizeRun);
  const latest = summaries[0];
  const deltas = summaries.slice(1).map((prior) => ({
    againstRunId: prior.runId,
    objectiveDelta: Number((latest.objectiveScore - prior.objectiveScore).toFixed(4)),
    confidenceDelta: Number((latest.overallConfidence - prior.overallConfidence).toFixed(4)),
    unitsDelta: latest.projectedUnits - prior.projectedUnits,
    revenueDelta: Number((latest.projectedRevenue - prior.projectedRevenue).toFixed(2)),
    grossProfitDelta: Number((latest.projectedGrossProfit - prior.projectedGrossProfit).toFixed(2)),
    inputHashChanged: latest.inputHash !== prior.inputHash,
    algorithmVersionChanged: latest.algorithmVersion !== prior.algorithmVersion,
  }));

  return { runs: summaries, deltas };
}

