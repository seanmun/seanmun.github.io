// File: src/app/dashboard/layout.tsx
// Purpose: The private dashboard is never to be indexed or previewed.
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Dashboard',
  description: '',
  robots: { index: false, follow: false, nocache: true },
  openGraph: null,
  twitter: null,
};

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return children;
}
