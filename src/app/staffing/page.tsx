import { Nav } from "@/components/Nav";
import { StaffingTimelineView } from "@/components/StaffingTimelineView";
import { getStaffingTimelineForRun } from "@/lib/engine/staffingAgent";
import { getOrComputeRun } from "@/lib/demoData";

export const dynamic = "force-dynamic";

export default async function StaffingPage() {
  const run = await getOrComputeRun();
  if (!run) {
    return (
      <main className="mx-auto max-w-6xl p-6">
        <h1 className="mb-2 text-2xl font-semibold">Staffing Timeline</h1>
        <p className="text-zinc-600 dark:text-zinc-300">No recommendation run available yet.</p>
      </main>
    );
  }

  const timeline = await getStaffingTimelineForRun(run.id);

  return (
    <main className="mx-auto max-w-6xl p-6">
      <h1 className="mb-2 text-2xl font-semibold">Staffing Timeline</h1>
      <p className="mb-4 text-zinc-600 dark:text-zinc-300">
        Workcenter allocation timeline for the latest run, with assigned tasks and unallocated exceptions.
      </p>
      <Nav />
      <StaffingTimelineView timeline={timeline} />
    </main>
  );
}

