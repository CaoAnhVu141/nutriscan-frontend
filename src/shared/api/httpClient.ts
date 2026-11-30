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

// const apiBaseUrl = import.meta.env.VITE_API_BASE_URL.replace(/\/$/, '')
const rawBaseUrl = import.meta.env.VITE_API_BASE_URL ?? '/api/v1'
const apiBaseUrl = rawBaseUrl.replace(/\/$/, '')
const parsedTimeout = Number(import.meta.env.VITE_API_TIMEOUT)
const requestTimeout = Number.isFinite(parsedTimeout) ? parsedTimeout : 10_000

async function parseJson(response: Response): Promise<unknown> {
  const contentType = response.headers.get('content-type') ?? ''
  if (!contentType.includes('application/json')) return null
  return response.json()
}

export async function postJson<TResponse, TBody>(
  path: string,
  body: TBody,
): Promise<TResponse> {
  const controller = new AbortController()
  const timeoutId = window.setTimeout(() => controller.abort(), requestTimeout)

  try {
    const response = await fetch(`${apiBaseUrl}${path}`, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    })

    const payload = await parseJson(response)

    if (!response.ok) {
      const errorBody = payload as ApiErrorBody | null
      throw new ApiError(
        errorBody?.error?.message ?? 'Không thể xử lý yêu cầu. Vui lòng thử lại.',
        response.status,
        errorBody?.error?.code,
        errorBody?.error?.details,
      )
    }

    return payload as TResponse
  } catch (error) {
    if (error instanceof ApiError) throw error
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
