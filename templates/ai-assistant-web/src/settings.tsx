// What the Settings page sets, kept in the browser's storage, and what the
// chat reads of it: the model a new chat starts with, the key that sends,
// whether a reply's thinking starts open, memory, and how long chats are kept.
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { DEFAULT_MODEL } from './chat/seed.ts';

export interface Settings {
  defaultModel: string;
  sendWithEnter: boolean;
  /** Keep each reply's thinking open once the answer starts. */
  keepThinkingOpen: boolean;
  memory: boolean;
  improve: boolean;
  shareOutside: boolean;
  keepFor: 'forever' | '90' | '30';
  language: string;
  /** The reading size of a reply, as a percent. */
  textSize: number;
  accent: string;
}

export const DEFAULTS: Settings = {
  defaultModel: DEFAULT_MODEL,
  sendWithEnter: true,
  keepThinkingOpen: false,
  memory: true,
  improve: false,
  shareOutside: false,
  keepFor: 'forever',
  language: 'en-GB',
  textSize: 100,
  accent: '#1e6c99',
};

const KEY = 'skimstone-settings';

/** The values a choice takes. A saved value outside them takes the default. */
const CHOICES: Partial<Record<keyof Settings, readonly unknown[]>> = {
  keepFor: ['forever', '90', '30'],
};

/**
 * The saved settings, each kept only when it has its default's type and, for
 * a choice, one of its values, so an old or edited entry can't be something
 * the page never wrote.
 */
function load(): Settings {
  let saved: unknown;
  try {
    saved = JSON.parse(localStorage.getItem(KEY) ?? '{}');
  } catch {
    // Storage is blocked or holds something else: start from the defaults.
    return DEFAULTS;
  }
  const settings: Record<string, unknown> = { ...DEFAULTS };
  if (saved && typeof saved === 'object') {
    for (const key of Object.keys(DEFAULTS) as (keyof Settings)[]) {
      if (!Object.hasOwn(saved, key)) continue;
      const value = (saved as Record<string, unknown>)[key];
      const choices = CHOICES[key];
      if (
        typeof value === typeof DEFAULTS[key] &&
        (!choices || choices.includes(value))
      ) {
        settings[key] = value;
      }
    }
  }
  return settings as unknown as Settings;
}

const SettingsContext = createContext<{
  settings: Settings;
  set: (changes: Partial<Settings>) => void;
}>({ settings: DEFAULTS, set: () => {} });

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState(load);
  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(settings));
    } catch {
      // Blocked storage keeps the settings for this visit only.
    }
  }, [settings]);
  return (
    <SettingsContext.Provider
      value={{
        settings,
        set: changes => setSettings(current => ({ ...current, ...changes })),
      }}
    >
      {children}
    </SettingsContext.Provider>
  );
}

export const useSettings = () => useContext(SettingsContext);
