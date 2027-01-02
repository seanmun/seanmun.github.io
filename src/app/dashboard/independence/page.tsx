// File: src/app/dashboard/independence/page.tsx
// Purpose: The private dashboard's Project Independence tab. Gated
// server-side: without a valid session cookie the page renders only the
// login form, and the data (fetched by the view from
// /api/dashboard/independence, which checks the same cookie) never leaves
// the server.

import DashboardTabs from '@/components/DashboardTabs';
import IndependenceView from '@/components/independence/IndependenceView';
import PasswordProtected from '@/components/PasswordProtected';
import { hasDashboardSession } from '@/lib/dashboard-auth';

export const dynamic = 'force-dynamic';

export default async function IndependencePage() {
  if (!(await hasDashboardSession())) {
    return (
      <div className="min-h-screen relative">
        <PasswordProtected />
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-6 max-w-3xl">
      <DashboardTabs active="independence" />
      <IndependenceView />
    </div>
  );
}
