'use client';

// The switch on the Amber Mode page: turns the theme on right where it is
// being described, and back to what the visitor had before.
import { useEffect, useRef, useState } from 'react';
import { Sun } from 'lucide-react';
import type { ThemeName } from '@/config/themes';
import { setSiteTheme } from '@/lib/site-theme';

export function AmberSwitch({ className, style }: { className?: string; style?: React.CSSProperties }) {
  const [on, setOn] = useState(false);
  const before = useRef<ThemeName | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    const read = () => setOn(root.getAttribute('data-theme') === 'amber');
    read();
    const watch = new MutationObserver(read);
    watch.observe(root, { attributes: true, attributeFilter: ['data-theme'] });
    return () => watch.disconnect();
  }, []);

  const toggle = () => {
    if (on) {
      setSiteTheme(before.current ?? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'default'));
    } else {
      const now = document.documentElement.getAttribute('data-theme');
      before.current = now === 'dark' ? 'dark' : 'default';
      setSiteTheme('amber');
    }
  };

  return (
    <button type="button" className={className} style={style} onClick={toggle} aria-pressed={on} data-track="Amber Mode switch">
      <Sun aria-hidden="true" style={{ width: 16, height: 16, marginRight: 8, flex: 'none' }} />
      {on ? 'Turn off Amber Mode' : 'Turn on Amber Mode'}
    </button>
  );
}
