// File: src/app/classic/page.tsx
// Purpose: The previous home page, kept at /classic now that the Deck is the
// home page. Kept out of search results so it does not compete with it.
import type { Metadata } from 'next';
import fs from 'fs';
import path from 'path';
import ClientWrapper from '@/components/ClientWrapper';
import { getGitStats } from '@/lib/github-stats';

// Refresh GitHub commit stats hourly
export const revalidate = 3600;

export const metadata: Metadata = {
  title: 'Classic | Sean Munley',
  robots: { index: false, follow: false },
  alternates: { canonical: '/' },
};

export default async function ClassicPage() {
  // Read images directory and get all image files
  const imagesDirectory = path.join(process.cwd(), 'public/images');
  const galleryImages = fs.readdirSync(imagesDirectory)
    // Filter for image files only
    .filter(file => /\.(jpg|jpeg|png|gif)$/i.test(file))
    // Add the /images/ prefix to each filename
    .map(file => `/images/${file}`);

  const gitStats = await getGitStats();

  return (
    <ClientWrapper galleryImages={galleryImages} gitStats={gitStats} />
  );
}
