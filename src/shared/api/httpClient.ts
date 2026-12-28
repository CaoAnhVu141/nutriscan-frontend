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

  constructor(
    message: string,
    status = 0,
    code?: string,
    details: ApiErrorDetail[] = [],
  ) {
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
const requestTimeout = Number.isFinite(parsedTimeout) ? parsedTimeout : 10_000

/**
 * AuthContext đăng ký hàm logout ở đây, để httpClient gọi ngược lại
 * khi refresh token cũng hết hạn.
 */
let onSessionExpired: (() => void) | null = null

export function registerSessionExpiredHandler(handler: (() => void) | null) {
  onSessionExpired = handler
}

async function parseJson(response: Response): Promise<unknown> {
  const contentType = response.headers.get('content-type') ?? ''
  if (!contentType.includes('application/json')) return null
  if (response.status === 204) return null
  return response.json()
}

function toApiError(payload: unknown, status: number): ApiError {
  const errorBody = payload as ApiErrorBody | null
  return new ApiError(
    errorBody?.error?.message ?? 'Không thể xử lý yêu cầu. Vui lòng thử lại.',
    status,
    errorBody?.error?.code,
    errorBody?.error?.details,
  )
}

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  body?: unknown
  /** false cho các endpoint công khai như /auth/login, /auth/register */
  auth?: boolean
  timeoutMs?: number
}

async function rawRequest(
  path: string,
  { method = 'GET', body, auth = true, timeoutMs }: RequestOptions,
): Promise<Response> {
  const controller = new AbortController()
  const timeout = Math.max(requestTimeout, timeoutMs ?? 0, body instanceof FormData ? 90_000 : 0)
  const timeoutId = window.setTimeout(() => controller.abort(), timeout)

  const headers: Record<string, string> = { Accept: 'application/json' }
  if (body !== undefined && !(body instanceof FormData)) headers['Content-Type'] = 'application/json'

  if (auth) {
    const accessToken = tokenStorage.getAccessToken()
    if (accessToken) headers.Authorization = `Bearer ${accessToken}`
  }

  try {
    return await fetch(`${apiBaseUrl}${path}`, {
      method,
      headers,
      body: body instanceof FormData ? body : body === undefined ? undefined : JSON.stringify(body),
      signal: controller.signal,
    })
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new ApiError('Kết nối quá thời gian. Vui lòng thử lại.')
    }
    throw new ApiError(
      'Không thể kết nối tới máy chủ. Hãy kiểm tra backend và thử lại.',
    )
  } finally {
    window.clearTimeout(timeoutId)
  }
}

/**
 * Đổi refresh token lấy cặp token mới. Nhiều request cùng gặp 401 sẽ
 * dùng chung một lần gọi, tránh spam /auth/refresh.
 */
let refreshPromise: Promise<boolean> | null = null

async function refreshTokens(): Promise<boolean> {
  const refreshToken = tokenStorage.getRefreshToken()
  if (!refreshToken) return false

  const response = await rawRequest('/auth/refresh', {
    method: 'POST',
    body: { refreshToken },
    auth: false,
  })

  if (!response.ok) return false

  const payload = (await parseJson(response)) as
    | { data?: { accessToken?: string; refreshToken?: string } }
    | null

  const next = payload?.data
  if (!next?.accessToken || !next?.refreshToken) return false

  tokenStorage.save(next.accessToken, next.refreshToken)
  return true
}

function refreshTokensOnce(): Promise<boolean> {
  refreshPromise ??= refreshTokens()
    .catch(() => false)
    .finally(() => {
      refreshPromise = null
    })
  return refreshPromise
}

export async function apiRequest<TResponse>(
  path: string,
  options: RequestOptions = {},
): Promise<TResponse> {
  let response = await rawRequest(path, options)

  // Access token hết hạn → thử refresh một lần rồi gọi lại.
  if (response.status === 401 && options.auth !== false) {
    const refreshed = await refreshTokensOnce()
    if (refreshed) {
      response = await rawRequest(path, options)
    } else {
      tokenStorage.clear()
      onSessionExpired?.()
    }
  }

  const payload = await parseJson(response)
  if (!response.ok) throw toApiError(payload, response.status)

  return payload as TResponse
}

export function postJson<TResponse, TBody>(
  path: string,
  body: TBody,
): Promise<TResponse> {
  return apiRequest<TResponse>(path, { method: 'POST', body, auth: false })
}
