import { defineStore } from 'pinia'
import type { User } from '@supabase/supabase-js'

export const useAuthStore = defineStore('auth', () => {
  const user = ref<User | null>(null)
  const loading = ref(true)

  const getClient = () => useNuxtApp().$supabase as ReturnType<typeof import('@supabase/supabase-js').createClient>

  /** セッション初期化・認証状態の購読（app起動時に1回呼ぶ） */
  const init = async () => {
    const supabase = getClient()
    const { data: { session } } = await supabase.auth.getSession()
    user.value = session?.user ?? null
    loading.value = false

    supabase.auth.onAuthStateChange((_event, session) => {
      user.value = session?.user ?? null
    })
  }

  /** サインアップ */
  const signUp = async (email: string, password: string, name: string) => {
    const supabase = getClient()
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { name } }
    })
    if (error) throw error
  }

  /** ログイン */
  const signIn = async (email: string, password: string) => {
    const supabase = getClient()
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) throw error
  }

  /** ログアウト */
  const signOut = async () => {
    const supabase = getClient()
    const { error } = await supabase.auth.signOut()
    if (error) throw error
    user.value = null
  }

  const isLoggedIn = computed(() => !!user.value)
  const displayName = computed(() =>
    (user.value?.user_metadata?.name as string | undefined) ?? user.value?.email ?? ''
  )

  return { user, loading, isLoggedIn, displayName, init, signUp, signIn, signOut }
})
