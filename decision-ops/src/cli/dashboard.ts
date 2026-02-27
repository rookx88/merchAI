import fs from "node:fs/promises";
import path from "node:path";
import { createServer } from "node:http";
import { buildRecommendations, makeOutputRows, rankRecommendations } from "../engine/scoring";
import { selectFeasiblePlan, constraintsRespected } from "../engine/selection";
import { generateScenario } from "../scenarios/generator";
import { Mode, PrioritizeOutput, Store } from "../schemas/v1";
import { envelope, loadStoreJson } from "../utils/retailLoader";

const DASHBOARD_FILE = path.resolve(process.cwd(), "./dashboard/index.html");

function send(res: any, status: number, body: string, contentType = "text/plain") {
  res.statusCode = status;
  res.setHeader("Content-Type", contentType);
  res.end(body);
}

function normalizePath(rawUrl: string | null | undefined) {
  if (!rawUrl) return "/";
  const pathname = new URL(rawUrl, "http://localhost").pathname;
  return pathname.endsWith("/") && pathname.length > 1 ? pathname.slice(0, -1) : pathname;
}

function parseQuery(rawUrl: string | null | undefined) {
  const url = new URL(rawUrl ?? "/", "http://localhost");
  return url.searchParams;
}

const DEFAULT_WEIGHTS: Record<Mode, PrioritizeOutput["objectives"]> = {
  balanced: { profit: 0.3, demand: 0.2, availability: 0.2, labor: 0.15, brand: 0.1, inventory: 0.05 },
  margin: { profit: 0.55, demand: 0.15, availability: 0.12, labor: 0.1, brand: 0.08, inventory: 0 },
  availability: { profit: 0.15, demand: 0.25, availability: 0.4, labor: 0.1, brand: 0.05, inventory: 0.05 },
  labor: { profit: 0.2, demand: 0.1, availability: 0.1, labor: 0.5, brand: 0.05, inventory: 0.05 },
};

async function readBody(req: any): Promise<string> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(Buffer.from(chunk));
  }
  return Buffer.concat(chunks).toString("utf8");
}

async function loadDashboardData(
  overrides?: Partial<{ mode: Mode; labor: number | null; capacity: number | null; store: Store }>
): Promise<PrioritizeOutput> {
  const mode = overrides?.mode ?? ((process.env.RETAIL_INTEL_MODE as Mode) || "balanced");
  const labor =
    overrides?.labor ??
    (Number.isFinite(Number(process.env.RETAIL_INTEL_LABOR_LIMIT))
      ? Number(process.env.RETAIL_INTEL_LABOR_LIMIT)
      : null);
  const capacity =
    overrides?.capacity ??
    (Number.isFinite(Number(process.env.RETAIL_INTEL_CAPACITY_LIMIT))
      ? Number(process.env.RETAIL_INTEL_CAPACITY_LIMIT)
      : null);

  let store: Store;
  if (overrides?.store) {
    store = overrides.store;
  } else {
    const input = process.env.RETAIL_INTEL_INPUT || "./data/store.json";
    try {
      store = await loadStoreJson(input);
    } catch {
      store = await generateScenario("small-store", undefined);
    }
  }

  const ranked = rankRecommendations(buildRecommendations(store, mode));
  const selected = selectFeasiblePlan(ranked, labor, capacity);

  const rankedRows = makeOutputRows(ranked);
  const selectedRows = selected.selected;

  return {
    mode,
    objectives: DEFAULT_WEIGHTS[mode],
    summary: {
      total_expected_margin_lift: Number(selectedRows.reduce((sum, row) => sum + row.expected_margin_lift, 0).toFixed(2)),
      total_labor_minutes_used: selectedRows.reduce((sum, row) => sum + row.required_labor_minutes, 0),
      total_units_to_move: selectedRows.reduce((sum, row) => sum + row.units_to_move, 0),
      constraints_respected: constraintsRespected(selected.selected, labor, capacity),
      labor_limit: labor,
      capacity_limit: capacity,
      ranked_count: rankedRows.length,
      selected_count: selectedRows.length,
    },
    ranked_recommendations: rankedRows,
    selected_plan: selectedRows,
  };
}

async function serveDashboard() {
  const server = createServer(async (req, res) => {
    const pathname = normalizePath(req.url);
    const searchParams = parseQuery(req.url);

    try {
      if (pathname === "/api/prioritize-floor") {
        const mode = searchParams.get("mode");
        const labor = searchParams.get("labor");
        const capacity = searchParams.get("capacity");
        const parsedMode: Mode | undefined =
          mode === "balanced" || mode === "margin" || mode === "availability" || mode === "labor" ? mode : undefined;
        const parsedLabor = labor !== null && Number.isFinite(Number(labor)) ? Number(labor) : null;
        const parsedCapacity = capacity !== null && Number.isFinite(Number(capacity)) ? Number(capacity) : null;

        let overrideStore: Store | undefined;
        if ((req.method ?? "GET").toUpperCase() === "POST") {
          const rawBody = await readBody(req);
          if (rawBody.trim().length > 0) {
            overrideStore = JSON.parse(rawBody) as Store;
          }
        }

        const body = envelope(
          await loadDashboardData({
            mode: parsedMode,
            labor: parsedLabor,
            capacity: parsedCapacity,
            store: overrideStore,
          }),
          true
        );
        return send(res, 200, body, "application/json");
      }

      if (pathname === "/") {
        const page = await fs.readFile(DASHBOARD_FILE, "utf8");
        return send(res, 200, page, "text/html; charset=utf-8");
      }

      return send(res, 404, JSON.stringify({ error: "Not found" }), "application/json");
    } catch (err: any) {
      return send(res, 500, `Server error: ${err.message || err}`);
    }
  });

  const port = Number(process.env.DECISIONOPS_DASHBOARD_PORT || 4000);
  server.listen(port, () => {
    console.log(`DecisionOps retail-intel dashboard running at http://localhost:${port}`);
    console.log("Endpoints: /api/prioritize-floor");
  });
}

serveDashboard().catch((err) => {
  console.error(err);
  process.exit(1);
});
