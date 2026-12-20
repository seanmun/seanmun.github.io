// File: src/components/DashboardTabs.tsx
// Purpose: The parts of the private dashboard, as tabs: Independence (the
// daily one, so it opens first), Job search and Analytics.
import Link from 'next/link';

const TABS = [
  { id: 'independence', label: 'Independence', href: '/dashboard' },
  { id: 'jobs', label: 'Job search', href: '/dashboard/jobs' },
  { id: 'analytics', label: 'Analytics', href: '/dashboard/analytics' },
] as const;

export default function DashboardTabs({ active }: { active: (typeof TABS)[number]['id'] }) {
  return (
    <nav aria-label="Dashboard" className="mb-6 flex gap-1 overflow-x-auto border-b border-gray-200 dark:border-gray-700">
      {TABS.map((t) => (
        <Link
          key={t.id}
          href={t.href}
          aria-current={t.id === active ? 'page' : undefined}
          className={`-mb-px whitespace-nowrap rounded-t px-3 sm:px-4 py-3 text-sm font-semibold border-b-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#2a78d6] ${
            t.id === active
              ? 'border-[#2a78d6] dark:border-[#3987e5] text-gray-900 dark:text-white'
              : 'border-transparent text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
          }`}
        >
          {t.label}
        </Link>
      ))}
    </nav>
  );
}
