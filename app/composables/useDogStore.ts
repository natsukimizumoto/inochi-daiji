import { db, type Dog } from './useDb'

/** 選択中の犬IDと犬一覧をモジュールレベルで保持（ルート遷移をまたいで維持） */
const _dogs = ref<Dog[]>([])
const _selectedDogId = ref<string>('')
const _initialized = ref(false)

export const useDogStore = () => {
  const selectedDog = computed<Dog | null>(
    () => _dogs.value.find(d => d.id === _selectedDogId.value) ?? null
  )

  const loadDogs = async () => {
    const list = (await db.dogs.toArray()).sort((a, b) =>
      a.createdAt < b.createdAt ? -1 : 1
    )
    _dogs.value = list
    if (!_selectedDogId.value && list.length > 0) {
      _selectedDogId.value = list[0].id
    }
    _initialized.value = true
  }

  const selectDog = (id: string) => {
    _selectedDogId.value = id
  }

  const saveDog = async (
    data: {
      name: string
      birthday?: string
      breed?: string
      memo?: string
      targetMin?: number
      targetMax?: number
    },
    id?: string
  ) => {
    const now = new Date().toISOString()
    if (id) {
      await db.dogs.update(id, { ...data, updatedAt: now })
    } else {
      const newId = crypto.randomUUID()
      await db.dogs.add({
        id: newId,
        name: data.name,
        birthday: data.birthday || undefined,
        breed: data.breed || undefined,
        memo: data.memo || undefined,
        targetMin: data.targetMin,
        targetMax: data.targetMax,
        createdAt: now,
        updatedAt: now
      })
      _selectedDogId.value = newId
    }
    await loadDogs()
  }

  const deleteDog = async (id: string) => {
    await db.dogs.delete(id)
    // 関連する日次ログ・写真も削除
    await db.daily_logs.where('dogId').equals(id).delete()
    await db.photos.where('dogId').equals(id).delete()

    if (_selectedDogId.value === id) {
      _selectedDogId.value = ''
    }
    await loadDogs()
  }

  return {
    dogs: _dogs,
    selectedDogId: _selectedDogId,
    selectedDog,
    initialized: _initialized,
    loadDogs,
    selectDog,
    saveDog,
    deleteDog
  }
}
