import type { Dog, DogInput } from '~/types'

export const useDogs = () => {
  const supabase = useSupabase()

  const fetchDogs = async (): Promise<Dog[]> => {
    const { data, error } = await supabase
      .from('dogs')
      .select('*')
      .order('created_at')
    if (error) throw error
    return data ?? []
  }

  const fetchDog = async (id: string): Promise<Dog | null> => {
    const { data, error } = await supabase
      .from('dogs')
      .select('*')
      .eq('id', id)
      .single()
    if (error) return null
    return data
  }

  const createDog = async (input: DogInput): Promise<Dog> => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error('ログインが必要です')

    const { data, error } = await supabase
      .from('dogs')
      .insert({ ...input, owner_user_id: user.id })
      .select()
      .single()
    if (error) throw error
    return data
  }

  const updateDog = async (id: string, input: DogInput): Promise<Dog> => {
    const { data, error } = await supabase
      .from('dogs')
      .update(input)
      .eq('id', id)
      .select()
      .single()
    if (error) throw error
    return data
  }

  const deleteDog = async (id: string): Promise<void> => {
    const { error } = await supabase.from('dogs').delete().eq('id', id)
    if (error) throw error
  }

  return { fetchDogs, fetchDog, createDog, updateDog, deleteDog }
}
