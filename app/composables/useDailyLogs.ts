import type { DailyLog, DailyLogInput } from '~/types'

export const useDailyLogs = () => {
  const supabase = useSupabase()

  /** 犬IDと期間でログ一覧を取得（日付降順） */
  const fetchLogs = async (dogId: string, fromDate: string, toDate: string): Promise<DailyLog[]> => {
    const { data, error } = await supabase
      .from('daily_logs')
      .select('*, photos(*)')
      .eq('dog_id', dogId)
      .gte('log_date', fromDate)
      .lte('log_date', toDate)
      .order('log_date', { ascending: false })
    if (error) throw error
    return data ?? []
  }

  /** 特定日のログを1件取得 */
  const fetchLog = async (dogId: string, logDate: string): Promise<DailyLog | null> => {
    const { data, error } = await supabase
      .from('daily_logs')
      .select('*, photos(*)')
      .eq('dog_id', dogId)
      .eq('log_date', logDate)
      .maybeSingle()
    if (error) throw error
    return data
  }

  /** 新規作成 */
  const createLog = async (dogId: string, logDate: string, input: DailyLogInput): Promise<DailyLog> => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error('ログインが必要です')

    const { data, error } = await supabase
      .from('daily_logs')
      .insert({ dog_id: dogId, log_date: logDate, ...input, created_by: user.id })
      .select()
      .single()
    if (error) throw error
    return data
  }

  /** 更新 */
  const updateLog = async (id: string, input: DailyLogInput): Promise<DailyLog> => {
    const { data, error } = await supabase
      .from('daily_logs')
      .update(input)
      .eq('id', id)
      .select()
      .single()
    if (error) throw error
    return data
  }

  /** 削除 */
  const deleteLog = async (id: string): Promise<void> => {
    const { error } = await supabase.from('daily_logs').delete().eq('id', id)
    if (error) throw error
  }

  /** 体重グラフ用：直近 n 日の体重のみ取得 */
  const fetchWeights = async (
    dogId: string,
    fromDate: string,
    toDate: string
  ): Promise<{ log_date: string; weight: number | null }[]> => {
    const { data, error } = await supabase
      .from('daily_logs')
      .select('log_date, weight')
      .eq('dog_id', dogId)
      .gte('log_date', fromDate)
      .lte('log_date', toDate)
      .order('log_date')
    if (error) throw error
    return data ?? []
  }

  return { fetchLogs, fetchLog, createLog, updateLog, deleteLog, fetchWeights }
}
