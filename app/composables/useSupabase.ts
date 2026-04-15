import type { SupabaseClient } from '@supabase/supabase-js'

/** Supabase クライアントを取得するショートハンド */
export const useSupabase = (): SupabaseClient => {
  const { $supabase } = useNuxtApp()
  return $supabase as SupabaseClient
}
