import type { Dog } from '~/types'

export const useDogsStore = defineStore('dogs', () => {
  const dogs = ref<Dog[]>([])
  const selectedDogId = ref<string | null>(null)
  const loading = ref(false)

  const selectedDog = computed(() =>
    dogs.value.find(d => d.id === selectedDogId.value) ?? null
  )

  const { fetchDogs: _fetchDogs } = useDogs()

  const load = async () => {
    loading.value = true
    try {
      dogs.value = await _fetchDogs()
      // 選択中の犬が存在しない場合は先頭を選択
      if (!dogs.value.find(d => d.id === selectedDogId.value)) {
        selectedDogId.value = dogs.value[0]?.id ?? null
      }
    } finally {
      loading.value = false
    }
  }

  const select = (dogId: string) => {
    selectedDogId.value = dogId
  }

  const addDog = (dog: Dog) => {
    dogs.value.push(dog)
    if (dogs.value.length === 1) selectedDogId.value = dog.id
  }

  const updateDogInStore = (dog: Dog) => {
    const idx = dogs.value.findIndex(d => d.id === dog.id)
    if (idx !== -1) dogs.value[idx] = dog
  }

  const removeDog = (dogId: string) => {
    dogs.value = dogs.value.filter(d => d.id !== dogId)
    if (selectedDogId.value === dogId) {
      selectedDogId.value = dogs.value[0]?.id ?? null
    }
  }

  return {
    dogs,
    selectedDogId,
    selectedDog,
    loading,
    load,
    select,
    addDog,
    updateDogInStore,
    removeDog
  }
})
