// What the layout holds for every page in it: the changes a button, a menu or
// a key asks for, the line that says one is done, and the open message.
import { createContext, useContext } from 'react';
import type { Change } from '../api';

export type Question = 'assign' | 'label' | 'snooze';

export interface App {
  /**
   * Makes a change to some conversations, says it's done and offers to undo
   * it. With no words it's quiet. Returns whether it went through.
   */
  act: (ids: string[], change: Change, words?: string) => Promise<boolean>;
  /** Runs any other call, then loads the mail again. */
  send: (
    call: () => Promise<unknown>,
    words?: string | (() => string)
  ) => Promise<boolean>;
  undo: () => void;
  /** Asks who, which labels, or until when. */
  ask: (question: Question, ids: string[]) => void;
  /** Opens a new message, or a draft by its id. */
  write: (draft?: string, pressed?: Element) => void;
}

export const AppContext = createContext<App | null>(null);

export function useApp() {
  const app = useContext(AppContext);
  if (!app) throw new Error('useApp belongs under the app’s layout.');
  return app;
}
