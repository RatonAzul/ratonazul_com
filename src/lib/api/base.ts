import jwt from 'jsonwebtoken';
import {
    MEDIA_TRACKER_API_URL, MOTORSPORT_API_URL,
    PRIVATE_MEDIA_TRACKER_API_JWT_SECRET, PRIVATE_MOTORSPORT_API_JWT_SECRET
} from "$env/static/private";

type RequestOptions = { claims?: Record<string, boolean>; signal?: AbortSignal };

export class ApiResponseError extends Error {
    constructor(public status: number, message: string, public detail?: string) {
        super(message);
    }
}

function generateToken(userId: string, secret: string, claims?: Record<string, boolean>): string {
    return jwt.sign({ ...claims, userId }, secret, { algorithm: 'HS256', expiresIn: '1h' });
}

async function makeRequest<T>(
    baseUrl: string,
    secret: string,
    endpoint: string,
    method: string,
    body?: unknown,
    params: Record<string, string> = {},
    userId: string = "",
    options?: RequestOptions
): Promise<T> {
    const url = new URL(`${baseUrl}${endpoint}`);
    Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v));

    const headers: Record<string, string> = {
        Authorization: `Bearer ${generateToken(userId, secret, options?.claims)}`,
    };
    if (body) {
        headers['Content-Type'] = 'application/json';
    }

    const res = await fetch(url.toString(), {
        method,
        signal: options?.signal,
        headers,
        body: body ? JSON.stringify(body) : undefined,
    });

    if (!res.ok) {
        const data = await res.json().catch(() => null);
        const detail = typeof data?.error === 'string' ? data.error : undefined;
        throw new ApiResponseError(res.status, `${method} ${endpoint} failed: ${res.status}`, detail);
    }
    if (res.status === 204 || res.headers.get('content-length') === '0') {
        return undefined as T;
    }

    return (await res.json()) as T;
}

export function createApiClient(baseUrl: string, secret: string) {
    return {
        get: <T>(endpoint: string, params?: Record<string, string>, userId = "", options?: RequestOptions) =>
            makeRequest<T>(baseUrl, secret, endpoint, 'GET', undefined, params, userId, options),
        post: <T>(endpoint: string, body: unknown, userId = "", options?: RequestOptions) =>
            makeRequest<T>(baseUrl, secret, endpoint, 'POST', body, undefined, userId, options),
        put: <T>(endpoint: string, body: unknown, userId = "", options?: RequestOptions) =>
            makeRequest<T>(baseUrl, secret, endpoint, 'PUT', body, undefined, userId, options),
        patch: <T>(endpoint: string, body: unknown, userId = "") =>
            makeRequest<T>(baseUrl, secret, endpoint, 'PATCH', body, undefined, userId),
        delete: <T>(endpoint: string, userId = "", options?: RequestOptions) =>
            makeRequest<T>(baseUrl, secret, endpoint, 'DELETE', undefined, undefined, userId, options),
    };
}


// API CLIENTS
export const motorsportApi = createApiClient(MOTORSPORT_API_URL, PRIVATE_MOTORSPORT_API_JWT_SECRET);
export const mediaTrackerApi = createApiClient(MEDIA_TRACKER_API_URL, PRIVATE_MEDIA_TRACKER_API_JWT_SECRET)