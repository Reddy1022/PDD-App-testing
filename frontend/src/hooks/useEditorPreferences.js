import { useState, useEffect } from 'react';

const STORAGE_KEY = 'cc_editor_prefs';
const DEFAULT_PREFS = {
  fontSize: 14,
  tabSize: 2,
  autoSave: true,
  minimap: false,
  wordWrap: 'on',
};

export const useEditorPreferences = () => {
  const [prefs, setPrefs] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? { ...DEFAULT_PREFS, ...JSON.parse(saved) } : DEFAULT_PREFS;
    } catch {
      return DEFAULT_PREFS;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      // ignore storage errors
    }
  }, [prefs]);

  const updatePref = (key, value) => {
    setPrefs((prev) => ({ ...prev, [key]: value }));
  };

  return { prefs, updatePref, setPrefs };
};
