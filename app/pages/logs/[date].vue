<script setup lang="ts">
definePageMeta({ ssr: false, layout: 'default' })

import { db, type DailyLog, type Photo } from '~/composables/useDb'
import { useDogStore } from '~/composables/useDogStore'
import { useWeightValidation } from '~/composables/useWeightValidation'
import { useJst } from '~/composables/useJst'
import { usePhoto } from '~/composables/usePhoto'
import { v4 as uuidv4 } from 'uuid'

const route = useRoute()
const router = useRouter()

const dogId = computed(() => String(route.query.dogId ?? ''))
const logDate = computed(() => String(route.params.date ?? ''))

const { selectedDog, dogs } = useDogStore()
const { validateWeight } = useWeightValidation()
const { formatJp } = useJst()
const { compressImage, deletePhotoByLog, getPhotoUrl } = usePhoto()

// ── フォーム状態 ──
const weight = ref('')
const memo = ref('')
const photoId = ref<string | undefined>(undefined)
const formError = ref('')
const photoError = ref('')
const saveStatus = ref<'idle' | 'saving' | 'saved'>('idle')
const existingLog = ref<DailyLog | null>(null)

// ── 写真状態（メモリ上のキャッシュ） ──
const photoPreviewUrl = ref<string | null>(null)
const pendingPhotoBlob = ref<Blob | null>(null)
const isPhotoLoading = ref(false)

// ── 初期ロード ──
const load = async () => {
  formError.value = ''
  photoError.value = ''
  if (!dogId.value) return

  const log = await db.daily_logs
    .where('[dogId+logDate]')
    .equals([dogId.value, logDate.value])
    .first()

  existingLog.value = log ?? null

  if (log) {
    weight.value = log.weight != null ? String(log.weight) : ''
    memo.value = log.memo ?? ''
    photoId.value = log.photoId

    // 保存済み写真のプレビューをロード
    if (photoPreviewUrl.value) URL.revokeObjectURL(photoPreviewUrl.value)
    photoPreviewUrl.value = null
    pendingPhotoBlob.value = null
    if (log.photoId) {
      const url = await getPhotoUrl(log.photoId)
      photoPreviewUrl.value = url
    }
  } else {
    weight.value = ''
    memo.value = ''
    photoId.value = undefined
    if (photoPreviewUrl.value) URL.revokeObjectURL(photoPreviewUrl.value)
    photoPreviewUrl.value = null
    pendingPhotoBlob.value = null
  }
}

onMounted(load)
onUnmounted(() => {
  if (photoPreviewUrl.value) URL.revokeObjectURL(photoPreviewUrl.value)
})
watch([() => route.params.date, () => route.query.dogId], load)

// ── 保存 ──
const save = async () => {
  formError.value = ''
  if (!dogId.value) { formError.value = 'dogId がありません'; return }

  const vd = validateWeight(weight.value)
  if (!vd.ok) { formError.value = vd.message; return }

  saveStatus.value = 'saving'
  const nowIso = new Date().toISOString()
  let logId: string

  if (existingLog.value) {
    await db.daily_logs.update(existingLog.value.id, {
      weight: vd.value,
      memo: memo.value.trim() || undefined,
      updatedAt: nowIso
    })
    logId = existingLog.value.id
  } else {
    logId = uuidv4()
    const newLog: DailyLog = {
      id: logId,
      dogId: dogId.value,
      logDate: logDate.value,
      weight: vd.value,
      memo: memo.value.trim() || undefined,
      createdAt: nowIso,
      updatedAt: nowIso
    }
    await db.daily_logs.add(newLog)
  }

  // 未保存の写真があればログ保存と同時に DB に書き込む
  if (pendingPhotoBlob.value) {
    await deletePhotoByLog(dogId.value, logDate.value)
    const newPhotoId = crypto.randomUUID()
    const photo: Photo = {
      id: newPhotoId,
      dogId: dogId.value,
      logDate: logDate.value,
      blob: pendingPhotoBlob.value,
      mimeType: 'image/jpeg',
      size: pendingPhotoBlob.value.size,
      createdAt: nowIso
    }
    await db.photos.add(photo)
    await db.daily_logs.update(logId, { photoId: newPhotoId, updatedAt: nowIso })
    photoId.value = newPhotoId
    pendingPhotoBlob.value = null
  }

  await load()
  saveStatus.value = 'saved'
  setTimeout(() => { saveStatus.value = 'idle' }, 2000)
}

// ── 削除 ──
const handleDelete = async () => {
  if (!existingLog.value) return
  const ok = window.confirm(`${formatJp(logDate.value)} のログを削除します。よろしいですか？`)
  if (!ok) return

  if (existingLog.value.photoId) {
    await db.photos.delete(existingLog.value.photoId)
  }
  await db.daily_logs.delete(existingLog.value.id)
  router.push('/history')
}

// ── 写真選択（圧縮してメモリに保持） ──
const onFileSelected = async (file: File) => {
  photoError.value = ''
  isPhotoLoading.value = true
  try {
    const blob = await compressImage(file)
    if (photoPreviewUrl.value) URL.revokeObjectURL(photoPreviewUrl.value)
    photoPreviewUrl.value = URL.createObjectURL(blob)
    pendingPhotoBlob.value = blob
  } catch (err: any) {
    photoError.value = err.message ?? '画像の処理に失敗しました'
  } finally {
    isPhotoLoading.value = false
  }
}

// ── 写真削除 ──
const onDeleteRequested = async () => {
  const ok = window.confirm('写真を削除しますか？')
  if (!ok) return

  if (pendingPhotoBlob.value) {
    // まだ DB 未保存なのでメモリだけクリア
    pendingPhotoBlob.value = null
  } else if (existingLog.value && photoId.value) {
    await deletePhotoByLog(dogId.value, logDate.value)
    await db.daily_logs.update(existingLog.value.id, {
      photoId: undefined,
      updatedAt: new Date().toISOString()
    })
    photoId.value = undefined
  }

  if (photoPreviewUrl.value) URL.revokeObjectURL(photoPreviewUrl.value)
  photoPreviewUrl.value = null
}

const dog = computed(() => selectedDog.value ?? dogs.value.find(d => d.id === dogId.value) ?? null)
</script>

<template>
  <div class="log-page">

    <!-- ヘッダー -->
    <div class="page-header">
      <button class="back-btn" @click="router.back()">← 戻る</button>
      <div class="page-title-wrap">
        <h1 class="page-title">{{ existingLog ? 'ログ編集' : 'ログ作成' }}</h1>
        <p class="page-subtitle">{{ dog?.name ?? '—' }} / {{ formatJp(logDate) }}</p>
      </div>
    </div>

    <div v-if="!dogId" class="error-msg">URLに dogId がありません</div>

    <template v-else>
      <!-- 体重 -->
      <section class="card">
        <h2 class="section-title">体重</h2>
        <div class="weight-input-row">
          <input
            v-model="weight"
            type="number"
            inputmode="decimal"
            step="0.01"
            min="0.1"
            max="30"
            placeholder="例: 3.25"
            class="weight-input"
          />
          <span class="weight-unit">kg</span>
        </div>
        <p v-if="formError" class="form-error">{{ formError }}</p>
      </section>

      <!-- メモ -->
      <section class="card">
        <h2 class="section-title">メモ</h2>
        <textarea
          v-model="memo"
          rows="4"
          placeholder="体調・食欲・服薬など（任意）"
          class="memo-textarea"
          maxlength="1000"
        />
      </section>

      <!-- 写真 -->
      <section class="card">
        <h2 class="section-title">写真</h2>
        <PhotoUpload
          :preview-url="photoPreviewUrl"
          :is-loading="isPhotoLoading"
          @file-selected="onFileSelected"
          @delete-requested="onDeleteRequested"
        />
        <p v-if="photoError" class="form-error" style="margin-top: 8px">{{ photoError }}</p>
        <p v-if="pendingPhotoBlob && !existingLog" class="photo-pending-note">
          保存ボタンを押すと写真も一緒に保存されます
        </p>
      </section>

      <!-- 保存・削除ボタン -->
      <div class="action-area">
        <button
          class="btn btn-primary btn-full"
          @click="save"
          :disabled="saveStatus === 'saving'"
        >
          <template v-if="saveStatus === 'saving'">保存中…</template>
          <template v-else-if="saveStatus === 'saved'">✓ 保存しました</template>
          <template v-else>{{ existingLog ? '更新する' : '保存する' }}</template>
        </button>

        <button
          v-if="existingLog"
          class="btn btn-danger btn-full"
          @click="handleDelete"
          :disabled="saveStatus === 'saving'"
        >
          このログを削除
        </button>
      </div>
    </template>
  </div>
</template>

<style scoped>
.log-page {
  padding-top: 8px;
}

.page-header {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  margin-bottom: 16px;
}

.back-btn {
  padding: 8px 0;
  background: none;
  border: none;
  font-size: 15px;
  color: #2e7d32;
  cursor: pointer;
  flex-shrink: 0;
  margin-top: 2px;
}

.page-title-wrap {
  flex: 1;
}

.page-title {
  font-size: 20px;
  font-weight: 700;
  margin: 0 0 2px;
}

.page-subtitle {
  font-size: 13px;
  color: #777;
  margin: 0;
}

.error-msg {
  padding: 12px;
  background: #fdecea;
  border-radius: 8px;
  color: #c0392b;
  font-size: 14px;
}

.card {
  background: #fff;
  border-radius: 12px;
  padding: 16px;
  margin-bottom: 12px;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.07);
}

.section-title {
  font-size: 14px;
  font-weight: 700;
  color: #444;
  margin: 0 0 10px;
}

.weight-input-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.weight-input {
  flex: 1;
  padding: 12px 14px;
  border: 1px solid #ddd;
  border-radius: 8px;
  font-size: 20px;
  font-weight: 600;
  -webkit-appearance: none;
  appearance: none;
  transition: border-color 0.15s;
}

.weight-input:focus {
  outline: none;
  border-color: #2e7d32;
  box-shadow: 0 0 0 3px rgba(46, 125, 50, 0.12);
}

.weight-unit {
  font-size: 18px;
  color: #555;
}

.form-error {
  font-size: 13px;
  color: #c0392b;
  margin: 8px 0 0;
}

.memo-textarea {
  width: 100%;
  padding: 10px 12px;
  border: 1px solid #ddd;
  border-radius: 8px;
  font-size: 15px;
  font-family: inherit;
  resize: vertical;
  transition: border-color 0.15s;
  box-sizing: border-box;
}

.memo-textarea:focus {
  outline: none;
  border-color: #2e7d32;
  box-shadow: 0 0 0 3px rgba(46, 125, 50, 0.12);
}

.photo-pending-note {
  font-size: 12px;
  color: #888;
  margin: 8px 0 0;
  text-align: center;
}

.action-area {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-top: 4px;
}

.btn {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 14px;
  border-radius: 10px;
  font-size: 16px;
  font-weight: 600;
  cursor: pointer;
  border: none;
  transition: background 0.15s, opacity 0.15s;
}

.btn:disabled {
  opacity: 0.55;
  cursor: default;
}

.btn-primary {
  background: #2e7d32;
  color: #fff;
}

.btn-primary:hover:not(:disabled) {
  background: #256428;
}

.btn-danger {
  background: #fff0ee;
  color: #c0392b;
  border: 1px solid #f5c6c6;
}

.btn-danger:hover:not(:disabled) {
  background: #fde0dc;
}

.btn-full {
  width: 100%;
}
</style>
