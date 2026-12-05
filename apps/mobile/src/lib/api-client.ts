import { ENV } from './env';
import { getAccessToken } from './secure-storage';

export interface ApiErrorPayload {
  code: string;
  message: string;
  details?: Record<string, unknown>;
  requestId?: string;
}

export class ApiClientError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: Record<string, unknown>;

  constructor(status: number, payload: ApiErrorPayload) {
    super(payload.message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = payload.code;
    this.details = payload.details;
  }

  get isPlanLimitReached(): boolean {
    return this.status === 402 && this.code === 'PLAN_LIMIT_REACHED';
  }
}

export async function apiFetch<TResponse>(
  path: string,
  init: RequestInit = {},
): Promise<TResponse> {
  const token = await getAccessToken();
  const headers = new Headers(init.headers);
  headers.set('Accept', 'application/json');
  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(`${ENV.API_URL}${path}`, {
    ...init,
    headers,
  });

  if (!response.ok) {
    let parsed: { error?: ApiErrorPayload } | null = null;
    try {
      parsed = (await response.json()) as { error?: ApiErrorPayload };
    } catch {
      // Ignore non-JSON error body
    }

    throw new ApiClientError(
      response.status,
      parsed?.error ?? {
        code: 'HTTP_ERROR',
        message: `Request failed with status ${response.status}`,
      },
    );
  }

  return (await response.json()) as TResponse;
}
