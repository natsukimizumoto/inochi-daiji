/** 犬プロフィールモーダルの開閉状態（モジュールレベルで保持） */
const _isOpen = ref(false)
const _editingDogId = ref<string | null>(null)

export const useDogModal = () => {
  const open = (dogId?: string) => {
    _editingDogId.value = dogId ?? null
    _isOpen.value = true
  }

  const close = () => {
    _isOpen.value = false
    _editingDogId.value = null
  }

  return {
    isOpen: _isOpen,
    editingDogId: _editingDogId,
    open,
    close
  }
}
