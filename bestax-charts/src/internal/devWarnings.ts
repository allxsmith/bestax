const warnedKeys = new Set<string>();

/** Test-only: lets each warning be logged again. */
export const resetDevWarnings = (): void => {
  warnedKeys.clear();
};

// Declared here because the package's tsconfig has no Node types. It stays a
// bare `process.env.NODE_ENV` so a bundler can replace it.
declare const process: { env: { NODE_ENV?: string } };

/** Whether this is a development build; false where there's no `process`. */
const isDev = (): boolean => {
  try {
    return process.env.NODE_ENV !== 'production';
  } catch {
    return false;
  }
};

/** Logs a warning in development, once per `key` for the life of the page. */
export const warnOnce = (key: string, message: string): void => {
  if (!isDev() || warnedKeys.has(key)) return;
  warnedKeys.add(key);
  console.warn(message);
};
