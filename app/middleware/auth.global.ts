/** 認証が不要なページ */
const PUBLIC_PATHS = ['/login', '/signup']

export default defineNuxtRouteMiddleware(async (to) => {
  if (PUBLIC_PATHS.includes(to.path)) return

  const supabase = useNuxtApp().$supabase as any
  const { data: { session } } = await supabase.auth.getSession()

  if (!session) {
    return navigateTo('/login')
  }
})
