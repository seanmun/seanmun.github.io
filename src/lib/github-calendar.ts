// File: src/lib/github-calendar.ts
// Purpose: The last year of GitHub activity, day by day, for the Deck.
// Server-only. Reads the public contribution calendar GitHub serves for a
// profile, so it needs no token and shows exactly what the profile shows.
// Pages that call this revalidate hourly. If GitHub changes the page or is
// down, this returns null and the section is simply left out.

const GITHUB_USER = 'seanmun';

export interface ContributionDay {
  date: string; // YYYY-MM-DD
  count: number;
  level: number; // 0 to 4, GitHub's own shading step
}

export interface ContributionYear {
  days: ContributionDay[]; // oldest first
  total: number;
  activeDays: number;
  best: ContributionDay;
}

export async function getContributionYear(): Promise<ContributionYear | null> {
  let html: string;
  try {
    const res = await fetch(`https://github.com/users/${GITHUB_USER}/contributions`, {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; portfolio-site)' },
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) {
      console.error(`GitHub calendar request failed: ${res.status}`);
      return null;
    }
    html = await res.text();
  } catch (err) {
    console.error('GitHub calendar unavailable:', err);
    return null;
  }

  // Each day is a cell carrying its date and shade; its count is in the tooltip tied to the cell's id
  const counts = new Map<string, number>();
  for (const m of html.matchAll(/<tool-tip[^>]*for="(contribution-day-component-\d+-\d+)"[^>]*>\s*(\d+) contribution/g)) {
    counts.set(m[1], Number(m[2]));
  }
  const days: ContributionDay[] = [];
  for (const m of html.matchAll(/data-date="(\d{4}-\d{2}-\d{2})" id="(contribution-day-component-\d+-\d+)" data-level="(\d)"/g)) {
    days.push({ date: m[1], count: counts.get(m[2]) ?? 0, level: Number(m[3]) });
  }
  // A year is 365 to 371 cells; anything far off means the page changed shape
  if (days.length < 300 || days.length > 380) {
    console.error(`GitHub calendar: unexpected shape (${days.length} days)`);
    return null;
  }
  days.sort((a, b) => a.date.localeCompare(b.date));

  const total = days.reduce((sum, d) => sum + d.count, 0);
  if (total === 0) return null;
  return {
    days,
    total,
    activeDays: days.filter((d) => d.count > 0).length,
    best: days.reduce((top, d) => (d.count > top.count ? d : top), days[0]),
  };
}
