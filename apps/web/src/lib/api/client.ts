type RequestOptions = {
  method?: string;
  body?: unknown;
  headers?: Record<string, string>;
  signal?: AbortSignal;
};

let accessToken: string | null = null;
let refreshPromise: Promise<boolean> | null = null;

export function setAccessToken(token: string | null) {
  accessToken = token;
}

export function getAccessToken() {
  return accessToken;
}

async function refreshToken(): Promise<boolean> {
  try {
    const res = await fetch('/api/v1/auth/refresh', {
      method: 'POST',
      credentials: 'include',
    });
    if (!res.ok) return false;
    const data = await res.json();
    accessToken = data.accessToken;
    return true;
  } catch {
    return false;
  }
}

export interface ApiErrorDetail {
  path?: string;
  message?: string;
}

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public details?: ApiErrorDetail[],
  ) {
    super(message);
    this.name = 'ApiError';
  }
}
export function refreshAccessToken(): Promise<boolean> {
  refreshPromise ??= refreshToken().finally(() => {
    refreshPromise = null;
  });
  return refreshPromise;
}
export async function api<T = unknown>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const { method = 'GET', body, headers = {}, signal } = options;

  const reqHeaders: Record<string, string> = { ...headers };
  if (body !== undefined) {
    reqHeaders['Content-Type'] = 'application/json';
  }
  if (accessToken) {
    reqHeaders['Authorization'] = `Bearer ${accessToken}`;
  }

  let res = await fetch(`/api/v1${path}`, {
    method,
    headers: reqHeaders,
    body: body !== undefined ? JSON.stringify(body) : undefined,
    credentials: 'include',
    signal,
  });

  // Token expired → try to refresh once
  if (res.status === 401 && accessToken) {
    const ok = await refreshAccessToken();
    // const ok = await refreshPromise;

    if (ok) {
      reqHeaders['Authorization'] = `Bearer ${accessToken}`;
      res = await fetch(`/api/v1${path}`, {
        method,
        headers: reqHeaders,
        body: body !== undefined ? JSON.stringify(body) : undefined,
        credentials: 'include',
        signal,
      });
    }
  }

  if (res.status === 204) return undefined as T;

  const data = await res.json().catch(() => null);

  if (!res.ok) {
    throw new ApiError(
      res.status,
      data?.code ?? 'UNKNOWN',
      data?.message ?? `Request failed with status ${res.status}`,
      Array.isArray(data?.details) ? data.details : undefined,
    );
  }

  return data as T;
}
