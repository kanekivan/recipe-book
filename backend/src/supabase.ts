import { createClient } from '@supabase/supabase-js'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { AppConfig } from './config.js'

const STATELESS_AUTH_OPTIONS = {
  autoRefreshToken: false,
  persistSession: false,
  detectSessionInUrl: false,
} as const

export function createAuthVerifierClient(config: AppConfig): SupabaseClient {
  return createClient(config.supabaseUrl, config.supabasePublishableKey, {
    auth: STATELESS_AUTH_OPTIONS,
  })
}

export function createUserClient(
  config: AppConfig,
  accessToken: string,
): SupabaseClient {
  return createClient(config.supabaseUrl, config.supabasePublishableKey, {
    accessToken: async () => accessToken,
    auth: STATELESS_AUTH_OPTIONS,
  })
}
