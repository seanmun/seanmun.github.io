// File: src/app/page.tsx
// Purpose: The home page: the Deck, every project as a card on the table.
// Title, description and share image come from the root layout.

import DeckPage from '@/components/deck/DeckPage';
import { projects } from '@/data/projects';
import { getGitStats } from '@/lib/github-stats';
import { getContributionYear } from '@/lib/github-calendar';

// Commit count on the back of card 00; refresh hourly
export const revalidate = 3600;

export default async function HomePage() {
  const [git, year] = await Promise.all([getGitStats(), getContributionYear()]);
  const stats = [
    { value: String(projects.length), label: 'Projects' },
    { value: String(projects.filter((p) => p.status === 'Prod').length), label: 'In production' },
    ...(git ? [{ value: git.totalCommits.toLocaleString('en-US'), label: 'Commits' }] : []),
  ];
  return <DeckPage stats={stats} year={year} />;
}
