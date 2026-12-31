import { useState, useEffect, useRef, useCallback } from 'react';
import { ThemeName } from '@/config/themes';
import { THEME_EVENT } from '@/lib/site-theme';

interface AccessibilitySettings {
  fontSize: 'small' | 'medium' | 'large';
  lineHeight: 'normal' | 'relaxed' | 'loose';
  theme: ThemeName;
}

const defaultSettings: AccessibilitySettings = {
  fontSize: 'medium',
  lineHeight: 'normal',
  theme: 'default'
};

export function useAccessibilitySettings() {
  const [settings, setSettings] = useState<AccessibilitySettings>(defaultSettings);
  const [isInitialized, setIsInitialized] = useState(false);
  // True once the visitor has picked a setting themselves (now or on an
  // earlier visit). Until then the theme follows the system and nothing is
  // saved, so it keeps following the system on later visits too.
  const chosen = useRef(false);

  useEffect(() => {
    // First, check if there are stored settings
    const stored = localStorage.getItem('accessibilitySettings');

    if (stored) {
      // If user has previously set preferences, use those
      chosen.current = true;
      setSettings(JSON.parse(stored));
    } else {
      // If no stored preferences, check system preference for dark mode
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      setSettings(prev => ({
        ...prev,
        theme: prefersDark ? 'dark' : 'default'
      }));
    }
    
    // Add listener for system theme changes (only matters if no stored preference)
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = (e: MediaQueryListEvent) => {
      if (!localStorage.getItem('accessibilitySettings')) {
        setSettings(prev => ({
          ...prev,
          theme: e.matches ? 'dark' : 'default'
        }));
      }
    };

    // A theme switched from elsewhere on the page (see site-theme.ts)
    const handleTheme = (e: Event) => {
      const theme = (e as CustomEvent<ThemeName>).detail;
      chosen.current = true;
      setSettings(prev => (prev.theme === theme ? prev : { ...prev, theme }));
    };

    mediaQuery.addEventListener('change', handleChange);
    window.addEventListener(THEME_EVENT, handleTheme);
    setIsInitialized(true);

    return () => {
      mediaQuery.removeEventListener('change', handleChange);
      window.removeEventListener(THEME_EVENT, handleTheme);
    };
  }, []);

  useEffect(() => {
    if (isInitialized) {
      // Only store settings when they're explicitly changed by the user
      if (chosen.current) {
        localStorage.setItem('accessibilitySettings', JSON.stringify(settings));
      }
      
      // Theme classes - Remove all possible themes, then add current
      document.documentElement.classList.remove('light', 'dark', 'amber', 'default', 'myspace', 'ecosystem');
      document.documentElement.classList.add(settings.theme);
      document.documentElement.setAttribute('data-theme', settings.theme);
      
      // Font size
      document.documentElement.style.fontSize = {
        small: '15px',
        medium: '16px',
        large: '19px'
      }[settings.fontSize];

      // Line height classes - add and remove from body
      document.body.classList.remove('line-height-normal', 'line-height-relaxed', 'line-height-loose');
      document.body.classList.add(`line-height-${settings.lineHeight}`);
    }
  }, [settings, isInitialized]);

  // What callers get as setSettings: the same setter, marked as the visitor's own choice
  const chooseSettings = useCallback<typeof setSettings>((value) => {
    chosen.current = true;
    setSettings(value);
  }, []);

  return { settings, setSettings: chooseSettings, isInitialized };
}