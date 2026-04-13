<script setup lang="ts">
import { useDogStore } from '~/composables/useDogStore'
import { useDogModal } from '~/composables/useDogModal'
import { db } from '~/composables/useDb'

const { saveDog, deleteDog, dogs } = useDogStore()
const { isOpen, editingDogId, close } = useDogModal()

const name = ref('')
const birthday = ref('')
const breed = ref('')
const memo = ref('')
const targetMin = ref('')
const targetMax = ref('')
const error = ref('')
const isSubmitting = ref(false)

const isEditing = computed(() => !!editingDogId.value)
const title = computed(() => (isEditing.value ? 'プロフィール編集' : '犬を追加'))

// モーダルが開いたときに既存データをロード
watch(isOpen, async (open) => {
  if (!open) return
  error.value = ''
  if (editingDogId.value) {
    const dog = await db.dogs.get(editingDogId.value)
    if (dog) {
      name.value = dog.name
      birthday.value = dog.birthday ?? ''
      breed.value = dog.breed ?? ''
      memo.value = dog.memo ?? ''
      targetMin.value = dog.targetMin != null ? String(dog.targetMin) : ''
      targetMax.value = dog.targetMax != null ? String(dog.targetMax) : ''
      return
    }
  }
  name.value = ''
  birthday.value = ''
  breed.value = ''
  memo.value = ''
  targetMin.value = ''
  targetMax.value = ''
})

const parseOptionalWeight = (v: string | number): number | undefined => {
  const s = String(v).trim()
  if (s === '') return undefined
  const n = Number(s)
  return Number.isNaN(n) ? undefined : Math.round(n * 100) / 100
}

const validateForm = (): boolean => {
  error.value = ''
  if (!name.value.trim()) {
    error.value = '名前は必須です'
    return false
  }
  const tMin = parseOptionalWeight(targetMin.value)
  const tMax = parseOptionalWeight(targetMax.value)
  if (tMin != null && (tMin <= 0 || tMin > 30)) {
    error.value = '目標体重（下限）は0.01〜30kgで入力してください'
    return false
  }
  if (tMax != null && (tMax <= 0 || tMax > 30)) {
    error.value = '目標体重（上限）は0.01〜30kgで入力してください'
    return false
  }
  if (tMin != null && tMax != null && tMin >= tMax) {
    error.value = '目標体重の上限は下限より大きい値にしてください'
    return false
  }
  return true
}

const submit = async () => {
  if (!validateForm()) return
  isSubmitting.value = true
  try {
    await saveDog(
      {
        name: name.value.trim(),
        birthday: birthday.value || undefined,
        breed: breed.value.trim() || undefined,
        memo: memo.value.trim() || undefined,
        targetMin: parseOptionalWeight(targetMin.value),
        targetMax: parseOptionalWeight(targetMax.value)
      },
      editingDogId.value ?? undefined
    )
    close()
  } finally {
    isSubmitting.value = false
  }
}

const handleDelete = async () => {
  if (!editingDogId.value) return
  const dog = dogs.value.find(d => d.id === editingDogId.value)
  const ok = window.confirm(
    `「${dog?.name ?? ''}」を削除します。\n関連する日次ログと写真もすべて削除されます。よろしいですか？`
  )
  if (!ok) return
  isSubmitting.value = true
  try {
    await deleteDog(editingDogId.value)
    close()
  } finally {
    isSubmitting.value = false
  }
}

const handleBackdropClick = (e: MouseEvent) => {
  if ((e.target as HTMLElement).classList.contains('modal-backdrop')) close()
}
</script>

<template>
  <Teleport to="body">
    <div v-if="isOpen" class="modal-backdrop" @click="handleBackdropClick">
      <div class="modal" role="dialog" aria-modal="true" :aria-label="title">
        <div class="modal-header">
          <h2 class="modal-title">{{ title }}</h2>
          <button class="close-btn" @click="close" aria-label="閉じる">✕</button>
        </div>

        <div class="modal-body">
          <div v-if="error" class="form-error">{{ error }}</div>

          <div class="form-group">
            <label class="form-label">
              名前 <span class="required">必須</span>
            </label>
            <input
              v-model="name"
              type="text"
              class="form-input"
              placeholder="例: ぽちくん"
              maxlength="50"
            />
          </div>

          <div class="form-group">
            <label class="form-label">誕生日</label>
            <input v-model="birthday" type="date" class="form-input" />
          </div>

          <div class="form-group">
            <label class="form-label">犬種</label>
            <input
              v-model="breed"
              type="text"
              class="form-input"
              placeholder="例: トイプードル"
              maxlength="50"
            />
          </div>

          <div class="form-group">
            <label class="form-label">目標体重 (kg)</label>
            <div class="weight-range">
              <input
                v-model="targetMin"
                type="number"
                step="0.01"
                min="0.1"
                max="30"
                class="form-input"
                placeholder="下限"
              />
              <span class="range-sep">〜</span>
              <input
                v-model="targetMax"
                type="number"
                step="0.01"
                min="0.1"
                max="30"
                class="form-input"
                placeholder="上限"
              />
              <span class="unit">kg</span>
            </div>
          </div>

          <div class="form-group">
            <label class="form-label">メモ</label>
            <textarea
              v-model="memo"
              class="form-textarea"
              placeholder="アレルギー・持病など"
              rows="3"
              maxlength="500"
            />
          </div>
        </div>

        <div class="modal-footer">
          <button
            v-if="isEditing"
            class="btn btn-danger"
            @click="handleDelete"
            :disabled="isSubmitting"
          >
            削除
          </button>
          <div class="footer-right">
            <button class="btn btn-ghost" @click="close" :disabled="isSubmitting">
              キャンセル
            </button>
            <button class="btn btn-primary" @click="submit" :disabled="isSubmitting">
              {{ isEditing ? '保存' : '追加' }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.modal-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(0,0,0,.45);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 200;
  padding: 16px;
}

.modal {
  background: #fff;
  border-radius: 12px;
  width: 100%;
  max-width: 440px;
  max-height: 90dvh;
  display: flex;
  flex-direction: column;
  box-shadow: 0 8px 32px rgba(0,0,0,.2);
  overflow: hidden;
}

.modal-header {
  display: flex;
  align-items: center;
  padding: 16px 20px;
  border-bottom: 1px solid #eee;
}

.modal-title {
  flex: 1;
  font-size: 17px;
  font-weight: 700;
  margin: 0;
}

.close-btn {
  background: none;
  border: none;
  font-size: 18px;
  cursor: pointer;
  color: #666;
  padding: 4px;
}

.modal-body {
  padding: 20px;
  overflow-y: auto;
  flex: 1;
}

.form-error {
  padding: 10px 12px;
  background: #fdecea;
  border: 1px solid #f5c6c6;
  border-radius: 6px;
  color: #c0392b;
  font-size: 13px;
  margin-bottom: 16px;
}

.form-group {
  margin-bottom: 16px;
}

.form-label {
  display: block;
  font-size: 13px;
  font-weight: 600;
  color: #444;
  margin-bottom: 6px;
}

.required {
  color: #e53e3e;
  font-size: 11px;
  margin-left: 4px;
  font-weight: 400;
}

.form-input {
  width: 100%;
  padding: 9px 12px;
  border: 1px solid #d0d0d0;
  border-radius: 8px;
  font-size: 15px;
  box-sizing: border-box;
  transition: border-color .15s;
}

.form-input:focus {
  outline: none;
  border-color: #2E7D32;
  box-shadow: 0 0 0 3px rgba(46,125,50,.15);
}

.form-textarea {
  width: 100%;
  padding: 9px 12px;
  border: 1px solid #d0d0d0;
  border-radius: 8px;
  font-size: 15px;
  box-sizing: border-box;
  resize: vertical;
  font-family: inherit;
  transition: border-color .15s;
}

.form-textarea:focus {
  outline: none;
  border-color: #2E7D32;
  box-shadow: 0 0 0 3px rgba(46,125,50,.15);
}

.weight-range {
  display: flex;
  align-items: center;
  gap: 8px;
}

.weight-range .form-input {
  flex: 1;
}

.range-sep {
  color: #666;
  flex-shrink: 0;
}

.unit {
  font-size: 14px;
  color: #666;
  flex-shrink: 0;
}

.modal-footer {
  display: flex;
  align-items: center;
  padding: 14px 20px;
  border-top: 1px solid #eee;
  gap: 8px;
}

.footer-right {
  display: flex;
  gap: 8px;
  margin-left: auto;
}

.btn {
  padding: 9px 18px;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  border: none;
  transition: background .15s, opacity .15s;
}

.btn:disabled {
  opacity: .5;
  cursor: not-allowed;
}

.btn-primary {
  background: #2E7D32;
  color: #fff;
}

.btn-primary:hover:not(:disabled) {
  background: #256428;
}

.btn-ghost {
  background: #f0f0f0;
  color: #444;
}

.btn-ghost:hover:not(:disabled) {
  background: #e0e0e0;
}

.btn-danger {
  background: #fdecea;
  color: #c0392b;
  border: 1px solid #f5c6c6;
}

.btn-danger:hover:not(:disabled) {
  background: #f9d6d2;
}
</style>
