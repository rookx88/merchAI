type StaffingSummary = {
  staffingPlanId: string;
  storeStatus: "GREEN" | "YELLOW" | "RED";
  newTalentRatio: number;
  totalAssignedMinutes: number;
  totalPlannedMinutes: number;
  assignmentCount: number;
  exceptionCount: number;
};

export function StaffingPanel({ staffing }: { staffing: StaffingSummary }) {
  const completion =
    staffing.totalPlannedMinutes === 0
      ? 0
      : Math.round((staffing.totalAssignedMinutes / staffing.totalPlannedMinutes) * 100);
  const statusTone =
    staffing.storeStatus === "RED"
      ? "text-rose-700 bg-rose-50 dark:bg-rose-950/50 dark:text-rose-300"
      : staffing.storeStatus === "GREEN"
        ? "text-emerald-700 bg-emerald-50 dark:bg-emerald-950/50 dark:text-emerald-300"
        : "text-amber-700 bg-amber-50 dark:bg-amber-950/50 dark:text-amber-300";

  return (
    <section className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold">Staffing Agent Allocation</h3>
        <span className={`rounded-full px-2 py-1 text-xs font-medium ${statusTone}`}>Store status: {staffing.storeStatus}</span>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-3 text-sm md:grid-cols-4">
        <div>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">Assigned vs Planned</p>
          <p className="font-semibold">
            {staffing.totalAssignedMinutes} / {staffing.totalPlannedMinutes} min ({completion}%)
          </p>
        </div>
        <div>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">Assignments</p>
          <p className="font-semibold">{staffing.assignmentCount}</p>
        </div>
        <div>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">Exceptions</p>
          <p className="font-semibold">{staffing.exceptionCount}</p>
        </div>
        <div>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">New Talent Ratio</p>
          <p className="font-semibold">{Math.round(staffing.newTalentRatio * 100)}%</p>
        </div>
      </div>
      <p className="mt-3 text-xs text-zinc-500 dark:text-zinc-400">Plan ID: {staffing.staffingPlanId}</p>
    </section>
  );
}

