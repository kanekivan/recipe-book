export class ApiError extends Error {
  status: number
  code: string
  fields?: Record<string, string>

  constructor(
    status: number,
    payload?: { code?: string; message?: string; fields?: Record<string, string> },
  ) {
    super(payload?.message ?? `Ошибка API: ${status}`)
    this.name = 'ApiError'
    this.status = status
    this.code = payload?.code ?? 'API_ERROR'
    this.fields = payload?.fields
  }
}

const rawApiBaseUrl = import.meta.env.VITE_API_BASE_URL
const apiBaseUrl = rawApiBaseUrl ? rawApiBaseUrl.replace(/\/+$/, '') : ''

export async function apiFetch<T>(
  path: string,
  accessToken: string,
  init: RequestInit = {},
): Promise<T> {
  if (!apiBaseUrl) {
    throw new ApiError(0, {
      code: 'CONFIG_ERROR',
      message: 'Не задана переменная VITE_API_BASE_URL в frontend/.env.local.',
    })
  }

  let response: Response
  try {
    response = await fetch(`${apiBaseUrl}${path}`, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
        ...init.headers,
      },
    })
  } catch {
    throw new ApiError(0, {
      code: 'NETWORK_ERROR',
      message:
        'Node API недоступен. Убедитесь, что backend запущен — просмотр и изменение через Supabase продолжают работать.',
    })
  }

  const payload = await response.json().catch(() => null)
  if (!response.ok) {
    throw new ApiError(response.status, payload?.error)
  }
  if (!payload || typeof payload !== 'object' || !('data' in payload)) {
    throw new ApiError(response.status, {
      code: 'INVALID_RESPONSE',
      message: 'Неожиданный формат ответа от API.',
    })
  }

  return payload.data as T
}
