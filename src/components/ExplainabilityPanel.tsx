type Explainability = {
  topDrivers: Array<{ driver: string; impact: number; detail: string }>;
  penaltyBreakdown?: {
    saturationPenalty: number;
    cannibalizationPenalty: number;
    campaignBoost: number;
  };
  constraintsChecked: Record<string, boolean>;
  zoneChoiceReason: string;
  tradeoffNote: string;
  reasonCodes: string[];
};

export function ExplainabilityPanel({ data }: { data: Explainability }) {
  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
      <h3 className="text-lg font-semibold">Why this recommendation</h3>
      <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-300">Top score drivers, constraints, and tradeoff context.</p>
      <div className="mt-4 grid gap-2 md:grid-cols-3">
        {data.topDrivers.map((driver) => (
          <div key={driver.driver} className="rounded-lg border border-zinc-200 bg-zinc-50 p-3 dark:border-zinc-700 dark:bg-zinc-800">
            <p className="text-xs uppercase tracking-wide text-zinc-500 dark:text-zinc-400">{driver.driver.replaceAll("_", " ")}</p>
            <p className="mt-1 text-lg font-semibold text-zinc-900 dark:text-zinc-100">{driver.impact}</p>
            <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-300">{driver.detail}</p>
          </div>
        ))}
      </div>
      <p className="mt-4 text-sm dark:text-zinc-200">
        <span className="font-medium text-zinc-900 dark:text-zinc-100">Zone rationale:</span> {data.zoneChoiceReason}
      </p>
      <p className="mt-2 text-sm dark:text-zinc-200">
        <span className="font-medium text-zinc-900 dark:text-zinc-100">Tradeoff:</span> {data.tradeoffNote}
      </p>
      {data.penaltyBreakdown ? (
        <div className="mt-3 grid grid-cols-1 gap-2 text-xs md:grid-cols-3">
          <div className="rounded border border-zinc-200 bg-zinc-50 px-2 py-1 dark:border-zinc-700 dark:bg-zinc-800">
            Saturation penalty: {data.penaltyBreakdown.saturationPenalty.toFixed(3)}
          </div>
          <div className="rounded border border-zinc-200 bg-zinc-50 px-2 py-1 dark:border-zinc-700 dark:bg-zinc-800">
            Cannibalization penalty: {data.penaltyBreakdown.cannibalizationPenalty.toFixed(3)}
          </div>
          <div className="rounded border border-zinc-200 bg-zinc-50 px-2 py-1 dark:border-zinc-700 dark:bg-zinc-800">
            Campaign boost: {data.penaltyBreakdown.campaignBoost.toFixed(3)}
          </div>
        </div>
      ) : null}
      <div className="mt-4 flex flex-wrap gap-2">
        {data.reasonCodes.map((code) => (
          <span
            key={code}
            className="rounded-full bg-indigo-50 px-2 py-1 text-xs text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300"
          >
            {code}
          </span>
        ))}
      </div>
      <div className="mt-4 grid gap-2 rounded-lg border border-zinc-200 bg-zinc-50 p-3 text-xs text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 md:grid-cols-2">
        {Object.entries(data.constraintsChecked).map(([key, value]) => (
          <div key={key} className="flex items-center justify-between rounded bg-white px-2 py-1 dark:bg-zinc-900">
            <span>{key.replaceAll("_", " ")}</span>
            <span className={value ? "text-emerald-700 dark:text-emerald-300" : "text-rose-700 dark:text-rose-300"}>
              {value ? "ok" : "fail"}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

