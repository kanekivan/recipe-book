export type AppConfig = {
  port: number
  host: string
  frontendOrigin: string
  supabaseUrl: string
  supabasePublishableKey: string
}

export function loadConfig(): AppConfig {
  const supabaseUrl = process.env.SUPABASE_URL?.trim() ?? ''
  const supabasePublishableKey = process.env.SUPABASE_PUBLISHABLE_KEY?.trim() ?? ''
  const rawFrontendOrigin = process.env.FRONTEND_ORIGIN?.trim() || 'http://localhost:5173'
  const frontendOrigin = rawFrontendOrigin
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean)
    .join(',')
  const host = process.env.HOST?.trim() || '0.0.0.0'
  const rawPort = process.env.PORT?.trim() || '3000'
  const port = Number(rawPort)

  const missing: string[] = []
  if (!supabaseUrl) missing.push('SUPABASE_URL')
  if (!supabasePublishableKey) missing.push('SUPABASE_PUBLISHABLE_KEY')

  if (missing.length > 0) {
    throw new Error(
      `Отсутствуют обязательные переменные окружения backend: ${missing.join(', ')}. Проверьте backend/.env по образцу backend/.env.example.`,
    )
  }

  if (
    supabasePublishableKey.startsWith('sb_secret_') ||
    supabasePublishableKey.toLowerCase().includes('service_role')
  ) {
    throw new Error(
      'В backend запрещено использовать secret / service_role ключ. Укажите SUPABASE_PUBLISHABLE_KEY.',
    )
  }

  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('Переменная PORT должна быть целым числом от 1 до 65535.')
  }

  return {
    port,
    host,
    frontendOrigin,
    supabaseUrl,
    supabasePublishableKey,
  }
}
