type Props = {
  used: number;
  total: number;
};

export function CapacityMeter({ used, total }: Props) {
  const pct = total === 0 ? 0 : Math.min(100, Math.round((used / total) * 100));
  const barTone = pct >= 90 ? "bg-rose-500" : pct >= 70 ? "bg-amber-500" : "bg-indigo-600";
  return (
    <div className="w-full">
      <div className="mb-1 flex justify-between text-xs text-zinc-600 dark:text-zinc-400">
        <span>Capacity</span>
        <span className="font-medium">
          {used}/{total} facings
        </span>
      </div>
      <div className="h-2.5 rounded bg-zinc-200 dark:bg-zinc-700">
        <div className={`h-2.5 rounded ${barTone}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

