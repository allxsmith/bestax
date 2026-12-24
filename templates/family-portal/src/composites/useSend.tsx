// Sends a change to the API, then loads the portal again so the page shows it.
// A change that fails says so in a toast and leaves the page as it was, and
// one that shows nowhere on the page can say it went through.
import { useState, type ReactNode } from 'react';
import { Toast } from '@allxsmith/bestax-bulma';
import { errorMessage } from '../blocks/auth-kit';
import { usePortal } from './usePortal';

export function useSend(): [
  send: (change: () => Promise<unknown>, done?: string) => Promise<boolean>,
  toast: ReactNode,
] {
  const { refresh } = usePortal();
  // Each message is a toast of its own, so the same one twice shows twice.
  const [word, setWord] = useState<{
    id: number;
    text: string;
    type: 'success' | 'danger';
  }>();
  const say = (text: string, type: 'success' | 'danger') =>
    setWord(last => ({ id: (last?.id ?? 0) + 1, text, type }));
  const send = async (change: () => Promise<unknown>, done?: string) => {
    try {
      await change();
      setWord(undefined);
      await refresh();
      if (done) say(done, 'success');
      return true;
    } catch (error) {
      say(errorMessage(error), 'danger');
      return false;
    }
  };
  const toast = word && (
    <Toast
      key={word.id}
      message={word.text}
      type={word.type}
      duration={6000}
      onClose={() => setWord(undefined)}
    />
  );
  return [send, toast];
}
