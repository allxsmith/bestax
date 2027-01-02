// The last thing that was done, said once at the foot of the window.
import { useSyncExternalStore } from 'react';
import { Toast } from '@allxsmith/bestax-bulma';

interface Word {
  id: number;
  text: string;
}
let word: Word | undefined;
const listeners = new Set<() => void>();
const set = (next: Word | undefined) => {
  word = next;
  listeners.forEach(listener => listener());
};
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const say = (text: string) => set({ id: (word?.id ?? 0) + 1, text });

export function Notice() {
  const said = useSyncExternalStore(subscribe, () => word);
  if (!said) return null;
  return (
    <Toast
      key={said.id}
      message={said.text}
      type="default"
      position="bottom-left"
      duration={6000}
      pauseOnHover
      closable
      onClose={() => {
        if (word?.id === said.id) set(undefined);
      }}
    />
  );
}
