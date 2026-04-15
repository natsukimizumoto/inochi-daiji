import type { Member, MemberRole } from '~/types'

export const useMembers = () => {
  const supabase = useSupabase()

  /** 犬IDのメンバー一覧を取得（ユーザー情報JOIN） */
  const fetchMembers = async (dogId: string): Promise<Member[]> => {
    const { data, error } = await supabase
      .from('members')
      .select('*, user:user_id(name, email)')
      .eq('dog_id', dogId)
      .order('created_at')
    if (error) throw error
    return data ?? []
  }

  /** メールアドレスでユーザーを招待 */
  const inviteMember = async (dogId: string, email: string, role: MemberRole): Promise<Member> => {
    // メールアドレスからユーザーIDを取得
    const { data: userData, error: userError } = await supabase
      .from('profiles')
      .select('id')
      .eq('email', email)
      .maybeSingle()
    if (userError) throw userError
    if (!userData) throw new Error('このメールアドレスのユーザーが見つかりません')

    const { data, error } = await supabase
      .from('members')
      .insert({ dog_id: dogId, user_id: userData.id, role })
      .select('*, user:user_id(name, email)')
      .single()
    if (error) {
      if (error.code === '23505') throw new Error('このユーザーはすでにメンバーです')
      throw error
    }
    return data
  }

  /** ロール変更 */
  const updateMemberRole = async (id: string, role: MemberRole): Promise<Member> => {
    const { data, error } = await supabase
      .from('members')
      .update({ role })
      .eq('id', id)
      .select('*, user:user_id(name, email)')
      .single()
    if (error) throw error
    return data
  }

  /** メンバー削除 */
  const removeMember = async (id: string): Promise<void> => {
    const { error } = await supabase.from('members').delete().eq('id', id)
    if (error) throw error
  }

  return { fetchMembers, inviteMember, updateMemberRole, removeMember }
}
