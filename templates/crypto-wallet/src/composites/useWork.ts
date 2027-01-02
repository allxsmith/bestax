import { useState } from 'react';

/** Runs one thing at a time that the wallet does, and keeps what it said when it couldn't. */
export function useWork() {
  const [work, setWork] = useState<{ id?: string; problem?: string }>({});
  return {
    /** What is running, by the name it was given. */
    running: work.id,
    problem: work.problem,
    clear: () => setWork({}),
    /** True once it is done, and false when it failed or something else is running. */
    async run(id: string, job: () => Promise<unknown>) {
      if (work.id) return false;
      setWork({ id });
      try {
        await job();
        setWork({});
        return true;
      } catch (error) {
        setWork({
          problem:
            error instanceof Error && error.message
              ? error.message
              : 'The wallet isn’t answering. Try again.',
        });
        return false;
      }
    },
  };
}
