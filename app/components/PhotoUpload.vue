<script setup lang="ts">
import { usePhoto } from '~/composables/usePhoto'

const props = defineProps<{
  previewUrl: string | null
  isLoading?: boolean
}>()

const emit = defineEmits<{
  (e: 'file-selected', file: File): void
  (e: 'delete-requested'): void
}>()

const { validateFile } = usePhoto()
const inputRef = ref<HTMLInputElement | null>(null)
const localError = ref('')

const onFileChange = (e: Event) => {
  const file = (e.target as HTMLInputElement).files?.[0]
  if (!file) return

  const v = validateFile(file)
  if (!v.ok) {
    localError.value = v.message
    if (inputRef.value) inputRef.value.value = ''
    return
  }

  localError.value = ''
  emit('file-selected', file)
  if (inputRef.value) inputRef.value.value = ''
}
</script>

<template>
  <div class="photo-upload">
    <div v-if="previewUrl" class="preview-wrapper">
      <img :src="previewUrl" alt="添付写真" class="preview-img" />
      <button
        class="delete-photo-btn"
        @click="$emit('delete-requested')"
        :disabled="isLoading"
        title="写真を削除"
      >
        <span class="material-icons">close</span>
      </button>
    </div>

    <label v-else class="upload-area" :class="{ loading: isLoading }">
      <input
        ref="inputRef"
        type="file"
        accept="image/jpeg,image/png"
        class="file-input"
        @change="onFileChange"
        :disabled="isLoading"
      />
      <span v-if="isLoading" class="upload-text">処理中…</span>
      <span v-else class="upload-text">
        <span class="material-icons upload-icon">photo_camera</span>
        写真を追加<br />
        <small>JPG・PNG / 3MBまで</small>
      </span>
    </label>

    <p v-if="localError" class="local-error">{{ localError }}</p>
  </div>
</template>

<style scoped>
.photo-upload {
  width: 100%;
}

.preview-wrapper {
  position: relative;
  display: block;
  width: 100%;
}

.preview-img {
  width: 100%;
  max-height: 280px;
  object-fit: contain;
  border-radius: 8px;
  background: #f0f0f0;
  display: block;
}

.delete-photo-btn {
  position: absolute;
  top: 8px;
  right: 8px;
  background: rgba(0, 0, 0, 0.55);
  color: #fff;
  border: none;
  border-radius: 50%;
  width: 30px;
  height: 30px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}

.delete-photo-btn .material-icons {
  font-size: 16px;
}

.delete-photo-btn:hover:not(:disabled) {
  background: rgba(0, 0, 0, 0.75);
}

.upload-area {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  min-height: 100px;
  border: 2px dashed #c8e6c9;
  border-radius: 8px;
  background: #f1f8f1;
  cursor: pointer;
  box-sizing: border-box;
  transition: background 0.15s;
}

.upload-area:hover:not(.loading) {
  background: #e8f5e9;
}

.upload-area.loading {
  cursor: wait;
  opacity: 0.7;
}

.file-input {
  display: none;
}

.upload-text {
  text-align: center;
  font-size: 13px;
  color: #555;
  line-height: 1.6;
}

.upload-icon {
  font-size: 28px;
  display: block;
  margin-bottom: 4px;
  color: #66bb6a;
}

.local-error {
  font-size: 13px;
  color: #c0392b;
  margin: 6px 0 0;
}
</style>
