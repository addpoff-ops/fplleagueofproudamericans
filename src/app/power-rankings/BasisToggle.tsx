"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

/**
 * Power Rankings' "Site rankings / Total Points" switch. The chosen button
 * lights up straight away and shows "Loading…" until the new view arrives.
 */
export default function BasisToggle({ basis, options }: { basis: string; options: { key: string; label: string; href: string }[] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [target, setTarget] = useState(basis);
  const active = pending ? target : basis;

  return (
    <div className="mb-4 flex flex-wrap items-center gap-3">
      <div className="inline-flex rounded-lg border border-zinc-200 bg-white p-1 text-sm dark:border-zinc-800 dark:bg-zinc-900">
        {options.map((o) => (
          <a
            key={o.key}
            href={o.href}
            aria-current={active === o.key ? "page" : undefined}
            onClick={(e) => {
              if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
              e.preventDefault();
              if (o.key === active) return;
              setTarget(o.key);
              startTransition(() => router.push(o.href, { scroll: false }));
            }}
            className={`rounded-md px-4 py-1.5 font-medium transition-colors ${
              active === o.key
                ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
                : "text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800"
            }`}
          >
            {o.label}
          </a>
        ))}
      </div>
      {pending && (
        <span role="status" className="inline-flex items-center gap-2 text-sm text-zinc-500">
          <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-zinc-300 border-t-zinc-600 dark:border-zinc-700 dark:border-t-zinc-300" />
          Loading…
        </span>
      )}
    </div>
  );
}
