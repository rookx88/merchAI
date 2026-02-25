type ScenarioRow = {
  scenario: string;
  projectedUnits: number;
  projectedRevenue: number;
  projectedGrossProfit: number;
  markdownRiskExposure: number;
};

function deltaBadge(value: number) {
  const sign = value > 0 ? "+" : "";
  const tone =
    value > 0
      ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300"
      : value < 0
        ? "bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300"
        : "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300";
  return (
    <span className={`rounded px-2 py-0.5 text-xs font-semibold ${tone}`}>
      {sign}
      {value.toLocaleString()}
    </span>
  );
}

export function ScenarioComparisonTable({ rows }: { rows: ScenarioRow[] }) {
  const baseline = rows.find((row) => row.scenario === "Balanced") ?? rows[0];
  return (
    <div className="rounded-xl border border-zinc-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
      <div className="grid gap-2 p-3 md:hidden">
        {rows.map((row) => (
          <div key={row.scenario} className="rounded-lg border border-zinc-200 bg-zinc-50 p-3 dark:border-zinc-700 dark:bg-zinc-800">
            <div className="mb-2 flex items-center justify-between">
              <span
                className={
                  row.scenario === "Balanced"
                    ? "rounded bg-indigo-50 px-2 py-1 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300"
                    : "font-medium dark:text-zinc-100"
                }
              >
                {row.scenario}
              </span>
              {deltaBadge(Math.round(row.projectedGrossProfit - baseline.projectedGrossProfit))}
            </div>
            <p className="text-xs text-zinc-600 dark:text-zinc-300">Units: {row.projectedUnits.toLocaleString()}</p>
            <p className="text-xs text-zinc-600 dark:text-zinc-300">Revenue: ${row.projectedRevenue.toLocaleString()}</p>
            <p className="text-xs text-zinc-600 dark:text-zinc-300">Gross Profit: ${row.projectedGrossProfit.toLocaleString()}</p>
            <p className="text-xs text-zinc-600 dark:text-zinc-300">Markdown Exposure: ${row.markdownRiskExposure.toLocaleString()}</p>
          </div>
        ))}
      </div>

      <div className="hidden overflow-x-auto md:block">
        <table className="w-full text-sm">
          <caption className="sr-only">Scenario comparison with projected units, revenue, profit, and markdown exposure.</caption>
          <thead className="bg-zinc-50 text-left text-xs uppercase tracking-wide text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
            <tr>
              <th scope="col" className="px-3 py-2">Scenario</th>
              <th scope="col" className="px-3 py-2">Projected Units</th>
              <th scope="col" className="px-3 py-2">Revenue</th>
              <th scope="col" className="px-3 py-2">Gross Profit</th>
              <th scope="col" className="px-3 py-2">Markdown Exposure</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr
                key={row.scenario}
                className="border-t border-zinc-100 hover:bg-zinc-50/70 dark:border-zinc-800 dark:hover:bg-zinc-800/70"
              >
                <td className="px-3 py-2 font-medium dark:text-zinc-100">
                  <span
                    className={
                      row.scenario === "Balanced"
                        ? "rounded bg-indigo-50 px-2 py-1 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300"
                        : ""
                    }
                  >
                    {row.scenario}
                  </span>
                </td>
                <td className="px-3 py-2 dark:text-zinc-200">
                  <div className="flex items-center gap-2">
                    <span>{row.projectedUnits}</span>
                    {deltaBadge(row.projectedUnits - baseline.projectedUnits)}
                  </div>
                </td>
                <td className="px-3 py-2 dark:text-zinc-200">
                  <div className="flex items-center gap-2">
                    <span>${row.projectedRevenue.toLocaleString()}</span>
                    {deltaBadge(Math.round(row.projectedRevenue - baseline.projectedRevenue))}
                  </div>
                </td>
                <td className="px-3 py-2 dark:text-zinc-200">
                  <div className="flex items-center gap-2">
                    <span>${row.projectedGrossProfit.toLocaleString()}</span>
                    {deltaBadge(Math.round(row.projectedGrossProfit - baseline.projectedGrossProfit))}
                  </div>
                </td>
                <td className="px-3 py-2 dark:text-zinc-200">
                  <div className="flex items-center gap-2">
                    <span>${row.markdownRiskExposure.toLocaleString()}</span>
                    {deltaBadge(Math.round(row.markdownRiskExposure - baseline.markdownRiskExposure))}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

