import { tokenStorage } from '@/shared/auth/tokenStorage'

export interface ApiErrorDetail {
    field: string
    message: string
}

interface ApiErrorBody {
    error?: {
        code?: string
        message?: string
        details?: ApiErrorDetail[]
    }
}

export class ApiError extends Error {
    readonly status: number
    readonly code?: string
    readonly details: ApiErrorDetail[]

    constructor(message: string, status = 0, code?: string, details: ApiErrorDetail[] = []) {
        super(message)
        this.name = 'ApiError'
        this.status = status
        this.code = code
        this.details = details
    }
}

const rawBaseUrl = import.meta.env.VITE_API_BASE_URL ?? '/api/v1'
const apiBaseUrl = rawBaseUrl.replace(/\/$/, '')
const parsedTimeout = Number(import.meta.env.VITE_API_TIMEOUT)
const requestTimeout = Number.isFinite(parsedTimeout) ? parsedTimeout : 60_000

/** AuthContext đăng ký hàm này để httpClient gọi ngược khi phiên hết hạn hẳn. */
let onSessionExpired: (() => void) | null = null
export function registerSessionExpiredHandler(handler: () => void) {
    onSessionExpired = handler
}

async function parseJson(response: Response): Promise<unknown> {
    const contentType = response.headers.get('content-type') ?? ''
    if (!contentType.includes('application/json')) return null
    return response.json()
}

function toApiError(response: Response, payload: unknown): ApiError {
    const body = payload as ApiErrorBody | null
    return new ApiError(
        body?.error?.message ?? 'Không thể xử lý yêu cầu. Vui lòng thử lại.',
        response.status,
        body?.error?.code,
        body?.error?.details,
    )
}

interface RequestOptions {
    method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE'
    body?: unknown
    /** false với các API công khai: login, register, refresh */
    withAuth?: boolean
}

async function sendRequest(path: string, options: RequestOptions): Promise<Response> {
    const { method = 'GET', body, withAuth = true } = options

    const controller = new AbortController()
    const timeoutId = window.setTimeout(() => controller.abort(), requestTimeout)

    const headers: Record<string, string> = { Accept: 'application/json' }
    if (body !== undefined) headers['Content-Type'] = 'application/json'

    if (withAuth) {
        const accessToken = tokenStorage.getAccessToken()
        if (accessToken) headers.Authorization = `Bearer ${accessToken}`
    }

    try {
        return await fetch(`${apiBaseUrl}${path}`, {
            method,
            headers,
            body: body === undefined ? undefined : JSON.stringify(body),
            signal: controller.signal,
        })
    } finally {
        window.clearTimeout(timeoutId)
    }
}

/** Chỉ cho phép 1 lần refresh chạy cùng lúc, dù 5 request cùng gặp 401. */
let refreshPromise: Promise<boolean> | null = null

async function refreshAccessToken(): Promise<boolean> {
    const refreshToken = tokenStorage.getRefreshToken()
    if (!refreshToken) return false

    try {
        const response = await sendRequest('/auth/refresh', {
            method: 'POST',
            body: { refreshToken },
            withAuth: false,
        })
        if (!response.ok) return false

        const payload = (await parseJson(response)) as {
            data?: { accessToken: string; refreshToken: string }
        } | null

        if (!payload?.data) return false
        tokenStorage.save(payload.data.accessToken, payload.data.refreshToken)
        return true
    } catch {
        return false
    }
}

async function ensureRefreshed(): Promise<boolean> {
    refreshPromise ??= refreshAccessToken().finally(() => {
        refreshPromise = null
    })
    return refreshPromise
}

export async function apiRequest<TResponse>(
    path: string,
    options: RequestOptions = {},
): Promise<TResponse> {
    const withAuth = options.withAuth ?? true

    try {
        let response = await sendRequest(path, options)

        // Access token hết hạn → refresh rồi thử lại đúng 1 lần
        if (response.status === 401 && withAuth) {
            const refreshed = await ensureRefreshed()
            if (refreshed) {
                response = await sendRequest(path, options)
            } else {
                tokenStorage.clear()
                onSessionExpired?.()
            }
        }

        const payload = await parseJson(response)
        if (!response.ok) throw toApiError(response, payload)

        return payload as TResponse
    } catch (error) {
        if (error instanceof ApiError) throw error
        if (error instanceof DOMException && error.name === 'AbortError') {
            throw new ApiError('Kết nối quá thời gian. Vui lòng thử lại.')
        }
        throw new ApiError('Không thể kết nối tới máy chủ. Hãy kiểm tra backend và thử lại.')
    }
}

export function postJson<TResponse, TBody>(path: string, body: TBody): Promise<TResponse> {
    return apiRequest<TResponse>(path, { method: 'POST', body, withAuth: false })
}