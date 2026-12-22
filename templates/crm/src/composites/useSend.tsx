// Sends a change to the API, then loads the book again so the page shows it.
// A change that fails says so in a toast and leaves the page as it was.
import { useState, type ReactNode } from 'react';
import { Toast } from '@allxsmith/bestax-bulma';
import { errorMessage } from '../blocks/auth-kit';
import { useCrm } from './useCrm';

export function useSend(): [
  send: (change: () => Promise<unknown>) => Promise<boolean>,
  problem: ReactNode,
] {
  const { refresh } = useCrm();
  const [problem, setProblem] = useState<string>();
  const send = async (change: () => Promise<unknown>) => {
    try {
      await change();
      setProblem(undefined);
      await refresh();
      return true;
    } catch (error) {
      setProblem(errorMessage(error));
      return false;
    }
  };
  return [
    send,
    problem && (
      <Toast
        message={problem}
        type="danger"
        duration={6000}
        onClose={() => setProblem(undefined)}
      />
    ),
  ];
}
