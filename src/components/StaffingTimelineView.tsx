type Assignment = {
  associateCode: string;
  associateName: string;
  taskType: string;
  start: string;
  end: string;
  allocatedMinutes: number;
  skuCode: string;
  zone: string;
  confidence: number;
};

type WorkcenterGroup = {
  workcenter: string;
  assignments: Assignment[];
};

type ExceptionRow = {
  reasonCode: string;
  requiredMinutes: number;
  missingMinutes: number;
  skuCode: string;
  zone: string;
};

type StaffingTimeline = {
  runId: string;
  status: string;
  staffingPlanId: string;
  shiftDate: Date | string;
  storeStatus: "GREEN" | "YELLOW" | "RED";
  totals: {
    assignedMinutes: number;
    plannedMinutes: number;
    assignmentCount: number;
    exceptionCount: number;
  };
  byWorkcenter: WorkcenterGroup[];
  exceptions: ExceptionRow[];
};

function minuteFromClock(clock: string) {
  const [hh, mm] = clock.split(":").map((v) => Number(v));
  return hh * 60 + mm;
}

function barStyle(start: string, end: string) {
  const dayStart = 5 * 60;
  const dayEnd = 22 * 60;
  const total = dayEnd - dayStart;
  const startPct = ((minuteFromClock(start) - dayStart) / total) * 100;
  const widthPct = ((minuteFromClock(end) - minuteFromClock(start)) / total) * 100;
  return {
    left: `${Math.max(0, Math.min(100, startPct)).toFixed(2)}%`,
    width: `${Math.max(2, Math.min(100, widthPct)).toFixed(2)}%`,
  };
}

export function StaffingTimelineView({ timeline }: { timeline: StaffingTimeline }) {
  const completion =
    timeline.totals.plannedMinutes === 0
      ? 0
      : Math.round((timeline.totals.assignedMinutes / timeline.totals.plannedMinutes) * 100);

  return (
    <section className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
      <div className="mb-4 grid grid-cols-1 gap-3 md:grid-cols-5">
        <div>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">Run ID</p>
          <p className="font-mono text-sm">{timeline.runId}</p>
        </div>
        <div>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">Plan ID</p>
          <p className="font-mono text-sm">{timeline.staffingPlanId}</p>
        </div>
        <div>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">Store Status</p>
          <p className="font-semibold">{timeline.storeStatus}</p>
        </div>
        <div>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">Coverage</p>
          <p className="font-semibold">
            {timeline.totals.assignedMinutes}/{timeline.totals.plannedMinutes} min ({completion}%)
          </p>
        </div>
        <div>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">Exceptions</p>
          <p className="font-semibold">{timeline.totals.exceptionCount}</p>
        </div>
      </div>

      <div className="space-y-4">
        {timeline.byWorkcenter.map((group) => (
          <div key={group.workcenter} className="rounded-lg border border-zinc-200 p-3 dark:border-zinc-800">
            <h4 className="mb-2 text-sm font-semibold">{group.workcenter}</h4>
            <div className="space-y-2">
              {group.assignments.map((assignment, idx) => (
                <div key={`${group.workcenter}-${assignment.associateCode}-${idx}`}>
                  <div className="mb-1 flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-600 dark:text-zinc-300">
                    <span>
                      {assignment.start}-{assignment.end} · {assignment.associateName} ({assignment.associateCode})
                    </span>
                    <span>
                      {assignment.taskType} · {assignment.skuCode} · {assignment.zone} · {assignment.allocatedMinutes}m
                    </span>
                  </div>
                  <div className="relative h-2 rounded bg-zinc-100 dark:bg-zinc-800">
                    <div
                      className="absolute top-0 h-2 rounded bg-indigo-500"
                      style={barStyle(assignment.start, assignment.end)}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {timeline.exceptions.length > 0 ? (
        <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 p-3 dark:border-rose-900/60 dark:bg-rose-950/30">
          <h4 className="text-sm font-semibold text-rose-700 dark:text-rose-300">Unallocated Tasks</h4>
          <div className="mt-2 space-y-1 text-xs text-rose-700 dark:text-rose-300">
            {timeline.exceptions.map((item, idx) => (
              <p key={`${item.skuCode}-${idx}`}>
                {item.skuCode} ({item.zone}) - {item.reasonCode} ({item.missingMinutes} min short)
              </p>
            ))}
          </div>
        </div>
      ) : null}
    </section>
  );
}

