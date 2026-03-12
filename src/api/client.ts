/**
 * API Client — base HTTP client for Crossword Chronicles.
 * Every request includes X-Device-ID header (no JWT, no auth).
 *
 * PRD §9.1
 */
import { z } from 'zod';
import { getDeviceId, getOrCreateDeviceId } from '@/lib/device';

const BASE_URL =
  process.env.EXPO_PUBLIC_API_URL ??
  (__DEV__
    ? 'http://localhost:3000/v1'
    : 'https://api.crosswordchronicles.com/v1');

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  schema?: z.ZodType<T>
): Promise<T> {
  // Always ensure we have a device ID — create one if it doesn't exist yet
  let deviceId = await getDeviceId();
  if (!deviceId) {
    deviceId = await getOrCreateDeviceId();
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'X-Device-ID': deviceId,
    ...(options.headers as Record<string, string> | undefined),
  };

  let response: Response;
  try {
    response = await fetch(`${BASE_URL}${path}`, { ...options, headers });
  } catch {
    throw new Error('Network error — please check your connection and try again.');
  }

  if (!response.ok) {
    throw new ApiError(response.status, `API error ${response.status}: ${path}`);
  }

  const json: unknown = await response.json();

  if (schema) {
    return schema.parse(json);
  }

  return json as T;
}

export const apiClient = {
  get: <T>(path: string, schema?: z.ZodType<T>) => request<T>(path, { method: 'GET' }, schema),
  post: <T>(path: string, body: unknown, schema?: z.ZodType<T>) =>
    request<T>(path, { method: 'POST', body: JSON.stringify(body) }, schema),
};
