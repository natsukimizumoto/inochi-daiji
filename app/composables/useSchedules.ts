import type { Schedule, ScheduleInput } from '~/types'

export const useSchedules = () => {
  const supabase = useSupabase()

  /** 犬IDでスケジュール一覧を取得（日付昇順） */
  const fetchSchedules = async (
    dogId: string,
    fromDate?: string,
    toDate?: string
  ): Promise<Schedule[]> => {
    let query = supabase
      .from('schedules')
      .select('*')
      .eq('dog_id', dogId)
      .order('date')

    if (fromDate) query = query.gte('date', fromDate)
    if (toDate) query = query.lte('date', toDate)

    const { data, error } = await query
    if (error) throw error
    return data ?? []
  }

  /** 新規作成 */
  const createSchedule = async (dogId: string, input: ScheduleInput): Promise<Schedule> => {
    const { data, error } = await supabase
      .from('schedules')
      .insert({ dog_id: dogId, ...input })
      .select()
      .single()
    if (error) throw error
    return data
  }

  /** 更新 */
  const updateSchedule = async (id: string, input: ScheduleInput): Promise<Schedule> => {
    const { data, error } = await supabase
      .from('schedules')
      .update(input)
      .eq('id', id)
      .select()
      .single()
    if (error) throw error
    return data
  }

  /** 削除 */
  const deleteSchedule = async (id: string): Promise<void> => {
    const { error } = await supabase.from('schedules').delete().eq('id', id)
    if (error) throw error
  }

  return { fetchSchedules, createSchedule, updateSchedule, deleteSchedule }
}
