import { useState } from 'react';

/**
 * Which problems a form's list of what to fix names: those the last send
 * found, less the ones fixed since. A field that goes wrong later says so
 * beside it, so the list's alert doesn't come back while someone types.
 * `wrong` names every field with a problem now, and `submitCount` is the
 * form's own.
 */
export function useListed(
  wrong: readonly string[],
  submitCount: number
): readonly string[] {
  const [last, setLast] = useState<{ send: number; names: readonly string[] }>({
    send: 0,
    names: [],
  });
  const names =
    last.send === submitCount
      ? last.names.filter(name => wrong.includes(name))
      : wrong;
  if (last.send !== submitCount || last.names.length !== names.length)
    setLast({ send: submitCount, names });
  return names;
}
