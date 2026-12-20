// What the Settings page sets, kept in the browser's storage, and what the
// chat reads of it: the model a new chat starts with, the key that sends, the
// steps under each reply, wrapped code, when a command asks first, and how
// long chats are kept.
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
  showSteps: boolean;
  wrapCode: boolean;
  /** Ask before every command, or only before one that changes files. */
  askFor: 'every' | 'changes';
  keepFor: 'forever' | '90' | '30';
}

const DEFAULTS: Settings = {
  defaultModel: DEFAULT_MODEL,
  sendWithEnter: true,
  showSteps: true,
  wrapCode: false,
  askFor: 'every',
  keepFor: 'forever',
};

const KEY = 'slatewing-settings';

function load(): Settings {
  try {
    const saved = JSON.parse(
      localStorage.getItem(KEY) ?? '{}'
    ) as Partial<Settings>;
    return { ...DEFAULTS, ...saved };
  } catch {
    // Storage is blocked or holds something else: start from the defaults.
    return DEFAULTS;
  }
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
