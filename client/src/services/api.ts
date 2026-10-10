export type ApiError = {
  code: string;
  message: string;
  details?: unknown;
};

export type ApiSuccess<T> = {
  success: true;
  data: T;
  message?: string;
  meta?: {
    page?: number;
    limit?: number;
    total?: number;
    totalPages?: number;
    unread?: number;
  };
};

const API_BASE = import.meta.env.VITE_API_URL || '';

let accessToken: string | null = localStorage.getItem('devdesk_access_token');

export function setAccessToken(token: string | null) {
  accessToken = token;
  if (token) localStorage.setItem('devdesk_access_token', token);
  else localStorage.removeItem('devdesk_access_token');
}

export function getAccessToken() {
  return accessToken;
}

export class ApiClientError extends Error {
  status: number;
  code: string;
  details?: unknown;

  constructor(status: number, error: ApiError) {
    super(error.message);
    this.status = status;
    this.code = error.code;
    this.details = error.details;
  }
}

export async function api<T>(
  path: string,
  options: RequestInit & { json?: unknown } = {},
): Promise<ApiSuccess<T>> {
  const headers = new Headers(options.headers || {});
  if (options.json !== undefined) headers.set('Content-Type', 'application/json');
  if (accessToken) headers.set('Authorization', `Bearer ${accessToken}`);

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
    credentials: 'include',
    body: options.json !== undefined ? JSON.stringify(options.json) : options.body,
  });

  const payload = await response.json().catch(() => ({
    success: false,
    error: { code: 'INVALID_JSON', message: 'Invalid server response' },
  }));

  if (!response.ok || payload.success === false) {
    throw new ApiClientError(response.status, payload.error || { code: 'ERROR', message: 'Request failed' });
  }

  return payload as ApiSuccess<T>;
}
