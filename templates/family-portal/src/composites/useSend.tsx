// Sends a change to the API, then loads the portal again so the page shows it.
// A change that fails says so in a toast and leaves the page as it was.
import { useState, type ReactNode } from 'react';
import { Toast } from '@allxsmith/bestax-bulma';
import { errorMessage } from '../blocks/auth-kit';
import { usePortal } from './usePortal';

export function useSend(): [
  send: (change: () => Promise<unknown>) => Promise<boolean>,
  problem: ReactNode,
] {
  const { refresh } = usePortal();
  // Each failure is a toast of its own, so the same one twice shows twice.
  const [problem, setProblem] = useState<{ id: number; text: string }>();
  const send = async (change: () => Promise<unknown>) => {
    try {
      await change();
      setProblem(undefined);
      await refresh();
      return true;
    } catch (error) {
      const text = errorMessage(error);
      setProblem(last => ({ id: (last?.id ?? 0) + 1, text }));
      return false;
    }
  };
  const toast = problem && (
    <Toast
      key={problem.id}
      message={problem.text}
      type="danger"
      duration={6000}
      onClose={() => setProblem(undefined)}
    />
  );
  return [send, toast];
}
