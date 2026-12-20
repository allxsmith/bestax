import '@testing-library/jest-dom/vitest';

// jsdom defines no web streams, but the environment keeps Node's `Response`,
// whose body is one. The chat hook's tests stream replies through it, as a
// browser's fetch does, so the class it uses becomes the global one.
if (typeof globalThis.ReadableStream === 'undefined') {
  const body = new Response('').body;
  if (body) Object.assign(globalThis, { ReadableStream: body.constructor });
}
