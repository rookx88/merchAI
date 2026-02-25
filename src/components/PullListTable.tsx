type PullItem = {
  skuCode: string;
  pullUnits: number;
  priority: number;
  targetZones: string[];
  confidenceScore?: number;
};

export function PullListTable({ items }: { items: PullItem[] }) {
  return (
    <div className="rounded-xl border border-zinc-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
      <div className="grid gap-2 p-3 md:hidden">
        {items.map((item) => (
          <div
            key={`${item.skuCode}-${item.priority}`}
            className="rounded-lg border border-zinc-200 bg-zinc-50 p-3 dark:border-zinc-700 dark:bg-zinc-800"
          >
            <div className="mb-2 flex items-center justify-between">
              <span className="inline-flex min-w-7 justify-center rounded-full bg-indigo-50 px-2 py-0.5 text-xs font-semibold text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300">
                #{item.priority}
              </span>
              <span className="rounded bg-emerald-50 px-2 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                {item.pullUnits} units
              </span>
            </div>
            <p className="font-medium text-zinc-900 dark:text-zinc-100">{item.skuCode}</p>
            <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-300">Target: {item.targetZones.join(", ")}</p>
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
              Confidence: {item.confidenceScore?.toFixed(2) ?? "n/a"}
            </p>
          </div>
        ))}
      </div>

      <div className="hidden overflow-x-auto md:block">
        <table className="w-full text-sm">
          <caption className="sr-only">Ranked pull recommendations with target zones.</caption>
          <thead className="bg-zinc-50 text-left text-xs uppercase tracking-wide text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
            <tr>
              <th scope="col" className="px-3 py-2">Priority</th>
              <th scope="col" className="px-3 py-2">SKU</th>
              <th scope="col" className="px-3 py-2">Pull Units</th>
              <th scope="col" className="px-3 py-2">Target Zone</th>
              <th scope="col" className="px-3 py-2">Confidence</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr
                key={`${item.skuCode}-${item.priority}`}
                className="border-t border-zinc-100 hover:bg-zinc-50/70 dark:border-zinc-800 dark:hover:bg-zinc-800/70"
              >
                <td className="px-3 py-2">
                  <span className="inline-flex min-w-7 justify-center rounded-full bg-indigo-50 px-2 py-0.5 text-xs font-semibold text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300">
                    #{item.priority}
                  </span>
                </td>
                <td className="px-3 py-2 font-medium text-zinc-900 dark:text-zinc-100">{item.skuCode}</td>
                <td className="px-3 py-2">
                  <span className="rounded bg-emerald-50 px-2 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                    {item.pullUnits} units
                  </span>
                </td>
                <td className="px-3 py-2 text-zinc-700 dark:text-zinc-300">{item.targetZones.join(", ")}</td>
                <td className="px-3 py-2 text-zinc-700 dark:text-zinc-300">
                  {item.confidenceScore?.toFixed(2) ?? "n/a"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

