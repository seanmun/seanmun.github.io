// File: src/app/reskin/page.tsx
// Purpose: A trial of the Deck reskin on its own route, so it can be tried
// and tuned without touching the home page. Kept out of search results.

import type { Metadata } from 'next';
import DeckPage from '@/components/deck/DeckPage';
import { projects } from '@/data/projects';
import { getGitStats } from '@/lib/github-stats';
import { getContributionYear } from '@/lib/github-calendar';

// Commit count on the back of card 00; refresh hourly like the home page
export const revalidate = 3600;

export const metadata: Metadata = {
  title: 'The Deck | Sean Munley',
  description: 'A trial reskin: every project as a card on the table.',
  robots: { index: false, follow: false },
};

export default async function ReskinPage() {
  const [git, year] = await Promise.all([getGitStats(), getContributionYear()]);
  const stats = [
    { value: String(projects.length), label: 'Projects' },
    { value: String(projects.filter((p) => p.status === 'Prod').length), label: 'In production' },
    ...(git ? [{ value: git.totalCommits.toLocaleString('en-US'), label: 'Commits' }] : []),
  ];
  return <DeckPage stats={stats} year={year} />;
}
