"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ThemeToggle } from "@/components/ThemeToggle";

const links = [
  { href: "/", label: "Store Overview" },
  { href: "/pull-recommendations", label: "Pull Recommendations" },
  { href: "/staffing", label: "Staffing Timeline" },
  { href: "/placement-plan", label: "Placement Plan" },
  { href: "/scenarios", label: "Scenario Simulator" },
  { href: "/feedback", label: "Execution Feedback" },
];

export function Nav() {
  const pathname = usePathname();
  return (
    <div className="mb-6 flex flex-wrap items-center gap-2 rounded-xl border border-zinc-200 bg-white p-2 dark:border-zinc-800 dark:bg-zinc-900">
      <nav className="flex flex-wrap gap-2" aria-label="Primary">
        {links.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className={`rounded-md px-3 py-1.5 text-sm transition ${
              pathname === link.href
                ? "bg-indigo-600 text-white shadow-sm"
                : "border border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
            } focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-zinc-900`}
            aria-current={pathname === link.href ? "page" : undefined}
          >
            {link.label}
          </Link>
        ))}
      </nav>
      <div className="ml-auto">
        <ThemeToggle />
      </div>
    </div>
  );
}

