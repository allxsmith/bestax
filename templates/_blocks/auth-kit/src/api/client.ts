// The app's only way to its backend: fetch, with the session in a cookie the
// app never reads. In the template the mock API in src/mocks answers these
// requests in the browser. Pointed at a real server, nothing here changes.

// A failed request, with the status and the error code the API gave.
export class ApiError extends Error {
  status: number;
  code: string;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

// fetch's options, named from fetch itself.
type RequestOptions = NonNullable<Parameters<typeof fetch>[1]>;

interface ErrorBody {
  error?: { code?: string; message?: string };
}

export async function request<T>(
  path: string,
  init: RequestOptions = {}
): Promise<T> {
  // Headers in any of the shapes fetch takes, JSON unless the caller says.
  const headers = new Headers(init.headers);
  if (!headers.has('content-type'))
    headers.set('content-type', 'application/json');
  const response = await fetch(path, {
    credentials: 'same-origin',
    ...init,
    headers,
  });
  const body = (await response.json().catch(() => ({}))) as T & ErrorBody;
  if (!response.ok) {
    throw new ApiError(
      response.status,
      body.error?.code ?? 'error',
      body.error?.message ?? `${path} answered ${response.status}.`
    );
  }
  return body;
}

export const get = <T>(path: string) => request<T>(path);

export const post = <T>(path: string, body?: unknown) =>
  request<T>(path, { method: 'POST', body: JSON.stringify(body ?? {}) });

export const del = <T>(path: string) => request<T>(path, { method: 'DELETE' });
