/** What to say about each field with a problem, by its name. */
export type Problems = Partial<Record<string, string>>;

/** A name, an @ and a domain with a dot. The server has the last word. */
export const isEmail = (text: string) =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text.trim());

/** What a bestax input takes to show its problem. */
export const problemProps = (problem: string | undefined) => ({
  message: problem,
  messageColor: 'danger' as const,
  color: problem ? ('danger' as const) : undefined,
  'aria-invalid': problem ? true : undefined,
});

// Your server's request goes here. This one sends nothing.
export const send = () => new Promise<void>(done => setTimeout(done, 600));
