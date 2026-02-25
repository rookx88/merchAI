import { CapacityMeter } from "@/components/CapacityMeter";

type Allocation = { skuCode: string; facings: number };

type Props = {
  zone: string;
  usedFacings: number;
  capacity: number;
  allocations: Allocation[];
};

export function ZoneCard({ zone, usedFacings, capacity, allocations }: Props) {
  const remaining = Math.max(capacity - usedFacings, 0);
  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-lg font-semibold">{zone}</h3>
        <span className="rounded-full bg-zinc-100 px-2 py-1 text-xs text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
          {remaining} open
        </span>
      </div>
      <CapacityMeter used={usedFacings} total={capacity} />
      <div className="mt-4 flex flex-wrap gap-2">
        {allocations.slice(0, 14).map((item) => (
          <span
            key={`${zone}-${item.skuCode}`}
            className="rounded-full border border-zinc-200 bg-zinc-50 px-3 py-1 text-xs font-medium text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
          >
            {item.skuCode} · {item.facings}f
          </span>
        ))}
      </div>
      {allocations.length > 14 ? (
        <p className="mt-3 text-xs text-zinc-500 dark:text-zinc-400">+{allocations.length - 14} more SKUs in this zone</p>
      ) : null}
    </div>
  );
}

