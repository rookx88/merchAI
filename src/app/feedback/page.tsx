import { FeedbackForm } from "@/components/FeedbackForm";
import { Nav } from "@/components/Nav";

export default function FeedbackPage() {
  return (
    <main className="mx-auto max-w-5xl p-6">
      <h1 className="mb-2 text-2xl font-semibold">Execution Feedback</h1>
      <p className="mb-4 text-zinc-600 dark:text-zinc-300">
        Capture execution confirmation and 24-72 hour outcome for future model calibration.
      </p>
      <Nav />
      <div className="mb-4 rounded-xl border border-zinc-200 bg-white p-4 text-sm text-zinc-700 shadow-sm dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300">
        Tip: if an item was not executed, include the operational blocker (`zone_full`, `no_time`, `item_missing`) so calibration can learn true constraints.
      </div>
      <FeedbackForm />
    </main>
  );
}

