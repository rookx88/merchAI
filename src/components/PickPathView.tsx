"use client";

type PickItem = {
  skuCode: string;
  pullUnits: number;
  targetZone: string;
};

export function PickPathView({ items }: { items: PickItem[] }) {
  const sorted = [...items].sort((a, b) => {
    if (a.targetZone !== b.targetZone) return a.targetZone.localeCompare(b.targetZone);
    return b.pullUnits - a.pullUnits;
  });

  return (
    <section className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
      <h3 className="text-sm font-semibold">Pick Path (Backroom Sequence)</h3>
      <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-300">
        Operational sequence to reduce backroom search and route associates by zone.
      </p>
      <ol className="mt-3 space-y-2">
        {sorted.slice(0, 12).map((item, index) => (
          <li
            key={`${item.skuCode}-${item.targetZone}-${index}`}
            className="flex items-center justify-between rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800"
          >
            <span>
              <span className="mr-2 inline-flex h-5 w-5 items-center justify-center rounded-full bg-indigo-600 text-xs text-white">
                {index + 1}
              </span>
              {item.skuCode} → {item.targetZone}
            </span>
            <span className="rounded bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
              {item.pullUnits} units
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}

