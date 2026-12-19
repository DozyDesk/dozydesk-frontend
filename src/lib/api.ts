import { useSession, type Tokens } from './session';

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api/v1';

/** `status` is the HTTP status, or 0 when the server could not be reached. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

type Method = 'PUT' | 'PATCH' | 'DELETE';

function send(path: string, body: unknown, token: string | null, method?: Method) {
  // A file upload sets its own multipart content type.
  const form = body instanceof FormData;
  return fetch(`${BASE_URL}${path}`, {
    method: method ?? (body === undefined ? 'GET' : 'POST'),
    headers: {
      ...(body === undefined || form ? {} : { 'Content-Type': 'application/json' }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body === undefined ? undefined : form ? body : JSON.stringify(body),
    signal: AbortSignal.timeout(20_000),
  }).catch(() => {
    throw new ApiError(0, 'Network error');
  });
}

let refreshing: Promise<string | null> | null = null;

// The backend rotates refresh tokens, so parallel requests must share one refresh call.
function refreshAccess() {
  refreshing ??= (async () => {
    const { refresh, setTokens, clear } = useSession.getState();
    const response = await send('/core/token/refresh', { refresh }, null);
    if (response.status === 401) {
      clear();
      return null;
    }
    if (!response.ok) throw new ApiError(response.status, 'Could not refresh the session');
    // This endpoint returns the tokens without the usual envelope.
    const tokens = (await response.json()) as Tokens;
    setTokens(tokens);
    return tokens.access;
  })().finally(() => {
    refreshing = null;
  });
  return refreshing;
}

async function request<T>(path: string, body: unknown, auth: boolean, method?: Method): Promise<T> {
  let response = await send(path, body, auth ? useSession.getState().access : null, method);
  if (auth && response.status === 401) {
    const access = await refreshAccess();
    if (access) response = await send(path, body, access, method);
    if (response.status === 401) useSession.getState().clear();
  }
  const payload = (await response.json().catch(() => null)) as {
    data?: T;
    message?: string;
  } | null;
  if (!response.ok) throw new ApiError(response.status, payload?.message ?? 'Request failed');
  return payload?.data as T;
}

export const api = {
  /** For routes that need no login. */
  publicPost: <T>(path: string, body: unknown) => request<T>(path, body, false),
  get: <T>(path: string) => request<T>(path, undefined, true),
  post: <T>(path: string, body: unknown) => request<T>(path, body, true),
  put: <T>(path: string, body: unknown) => request<T>(path, body, true, 'PUT'),
  patch: <T>(path: string, body: unknown) => request<T>(path, body, true, 'PATCH'),
  /** Sends a file; the backend stores it and answers with its address. */
  upload: <T>(path: string, form: FormData) => request<T>(path, form, true),
  delete: <T>(path: string) => request<T>(path, undefined, true, 'DELETE'),
};
