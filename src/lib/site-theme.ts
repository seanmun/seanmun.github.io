// Change the site theme from anywhere on the page, e.g. the "Turn on Amber
// Mode" button on the Amber Mode page. Saves it as the visitor's choice,
// applies it straight away (some pages have no settings menu mounted), and
// tells any mounted settings menu so its own state stays in step.
import type { ThemeName } from '@/config/themes';

export const THEME_EVENT = 'site-theme-change';
const KEY = 'accessibilitySettings';

export function setSiteTheme(theme: ThemeName) {
  let saved: Record<string, unknown> = {};
  try { saved = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { /* start fresh */ }
  try { localStorage.setItem(KEY, JSON.stringify({ fontSize: 'medium', lineHeight: 'normal', ...saved, theme })); } catch { /* private mode: still apply below */ }
  const root = document.documentElement;
  root.classList.remove('light', 'dark', 'amber', 'default', 'myspace', 'ecosystem');
  root.classList.add(theme);
  root.setAttribute('data-theme', theme);
  window.dispatchEvent(new CustomEvent(THEME_EVENT, { detail: theme }));
}
