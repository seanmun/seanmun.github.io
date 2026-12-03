'use client';
import { useState } from 'react';
import dynamic from 'next/dynamic';
import type { MuseumProject, PanelContent } from './layout';
import { MuseumDoors, type DoorsState } from './Doors';

const Museum = dynamic(() => import('./Museum'), {
  ssr: false,
  loading: () => <div className="fixed inset-0 bg-[#d9d5ce]" />,
});

// The front doors (the loading screen) are drawn here, not in Museum, so
// they are in the server's HTML: up, and loading, before the museum's own
// code has even been fetched
export default function MuseumClient({ projects, ordinals, tours }: { projects: MuseumProject[]; ordinals: string[]; tours: Record<string, PanelContent[]> }) {
  const [doors, setDoors] = useState<DoorsState>({ progress: 0, ready: false, failed: false });
  return (
    <>
      <Museum projects={projects} ordinals={ordinals} tours={tours} onDoors={setDoors} />
      <MuseumDoors {...doors} />
    </>
  );
}
