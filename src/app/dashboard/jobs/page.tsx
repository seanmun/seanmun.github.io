// File: src/app/dashboard/jobs/page.tsx
// Purpose: The private dashboard's Job search tab. Gated server-side like
// the others: without a valid session cookie the page renders only the
// login form, and the data (fetched by the view from /api/dashboard/jobs,
// which checks the same cookie) never leaves the server.

import DashboardTabs from '@/components/DashboardTabs';
import JobsView from '@/components/jobs/JobsView';
import PasswordProtected from '@/components/PasswordProtected';
import { hasDashboardSession } from '@/lib/dashboard-auth';

export const dynamic = 'force-dynamic';

export default async function JobsPage() {
  if (!(await hasDashboardSession())) {
    return (
      <div className="min-h-screen relative">
        <PasswordProtected />
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-6 max-w-3xl">
      <DashboardTabs active="jobs" />
      <JobsView />
    </div>
  );
}
