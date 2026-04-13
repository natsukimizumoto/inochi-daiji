<script setup lang="ts">
definePageMeta({ ssr: false, layout: 'default' })

import { db, type DailyLog } from '~/composables/useDb'
import { useDogStore } from '~/composables/useDogStore'
import { useDogModal } from '~/composables/useDogModal'
import { useJst } from '~/composables/useJst'

const { selectedDogId, selectedDog, dogs } = useDogStore()
const { open: openDogModal } = useDogModal()
const { todayJst, formatJp, subtractDays } = useJst()

// ── 過去日ログ追加 ──
const showAddForm = ref(false)
const newLogDate = ref(todayJst())

const goToLog = () => {
  if (!newLogDate.value || !selectedDogId.value) return
  navigateTo(`/logs/${newLogDate.value}?dogId=${selectedDogId.value}`)
}

// ── 期間フィルタ ──
type Period = 7 | 30 | 90
const period = ref<Period>(30)
const setPeriod = (p: Period) => { period.value = p }

const logs = ref<DailyLog[]>([])
// 写真のある日付セット
const photoDates = ref<Set<string>>(new Set())

const loadLogs = async () => {
  if (!selectedDogId.value) { logs.value = []; return }

  const today = todayJst()
  const from = subtractDays(today, period.value - 1)

  const rows = await db.daily_logs
    .where('dogId').equals(selectedDogId.value)
    .filter(l => l.logDate >= from && l.logDate <= today)
    .toArray()

  rows.sort((a, b) => (a.logDate < b.logDate ? 1 : -1))
  logs.value = rows

  // 写真のある日付を取得
  const photos = await db.photos.where('dogId').equals(selectedDogId.value).toArray()
  photoDates.value = new Set(photos.map(p => p.logDate))
}

onMounted(loadLogs)
watch([selectedDogId, period], loadLogs)

const formatMemo = (m?: string) => {
  if (!m) return '—'
  const s = m.replace(/\s+/g, ' ').trim()
  return s.length > 28 ? s.slice(0, 28) + '…' : s
}
</script>

<template>
  <div class="history-page">

    <!-- 犬未登録 -->
    <div v-if="dogs.length === 0" class="empty-state">
      <span class="material-icons empty-icon">pets</span>
      <p class="empty-title">まだ犬が登録されていません</p>
      <button class="btn btn-primary" @click="openDogModal()">犬を登録する</button>
    </div>

    <template v-else>
      <div class="page-header">
        <h1 class="page-title">{{ selectedDog?.name ?? '—' }} の履歴</h1>
        <button
          class="add-icon-btn"
          :class="{ active: showAddForm }"
          title="日付を指定して記録を追加"
          @click="showAddForm = !showAddForm"
        >
          <span class="material-icons">add</span>
        </button>
      </div>

      <!-- 過去日付への記録追加 -->
      <div v-if="showAddForm" class="add-log-card">
        <p class="add-log-label">記録する日付を選択</p>
        <div class="add-log-row">
          <input
            v-model="newLogDate"
            type="date"
            :max="todayJst()"
            class="date-input"
          />
          <button class="btn btn-primary" @click="goToLog">記録する</button>
        </div>
      </div>

      <!-- 期間フィルタ -->
      <div class="period-filter">
        <button
          v-for="p in [7, 30, 90] as Period[]"
          :key="p"
          class="period-btn"
          :class="{ active: period === p }"
          @click="setPeriod(p)"
        >
          {{ p }}日
        </button>
      </div>

      <!-- ログ一覧 -->
      <div v-if="logs.length === 0" class="empty-logs">
        <p>この期間の記録はありません</p>
        <NuxtLink :to="`/logs/${todayJst()}?dogId=${selectedDogId}`" class="btn btn-primary">
          今日のログを入力する
        </NuxtLink>
      </div>

      <div v-else class="log-list">
        <div
          v-for="log in logs"
          :key="log.id"
          class="log-item"
        >
          <div class="log-date">{{ formatJp(log.logDate) }}</div>
          <div class="log-body">
            <div class="log-weight">
              <span v-if="log.weight != null" class="weight-value">{{ log.weight }}<span class="unit">kg</span></span>
              <span v-else class="no-data">体重なし</span>
            </div>
            <div class="log-memo">{{ formatMemo(log.memo) }}</div>
          </div>
          <div class="log-actions">
            <span v-if="photoDates.has(log.logDate)" class="material-icons photo-badge" title="写真あり">photo_camera</span>
            <NuxtLink
              :to="`/logs/${log.logDate}?dogId=${selectedDogId}`"
              class="edit-link"
            >
              編集
            </NuxtLink>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>

<style scoped>
.history-page {
  padding-top: 8px;
}

.empty-state {
  text-align: center;
  padding: 48px 16px;
}

.empty-icon {
  font-size: 56px;
  color: #a5d6a7;
  display: block;
  margin: 0 0 12px;
}

.empty-title {
  font-size: 17px;
  font-weight: 700;
  margin: 0 0 20px;
}

.page-header {
  display: flex;
  align-items: center;
  margin-bottom: 14px;
}

.page-title {
  font-size: 18px;
  font-weight: 700;
  margin: 0;
  flex: 1;
}

.add-icon-btn {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  border: 1px solid #c8e6c9;
  background: #fff;
  color: #2E7D32;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  flex-shrink: 0;
  transition: background .15s;
}

.add-icon-btn.active {
  background: #2E7D32;
  color: #fff;
}

.add-log-card {
  background: #fff;
  border-radius: 10px;
  padding: 14px 16px;
  margin-bottom: 14px;
  box-shadow: 0 1px 3px rgba(0,0,0,.07);
}

.add-log-label {
  font-size: 13px;
  font-weight: 600;
  color: #555;
  margin: 0 0 10px;
}

.add-log-row {
  display: flex;
  gap: 10px;
  align-items: center;
}

.date-input {
  flex: 1;
  padding: 9px 12px;
  border: 1px solid #ddd;
  border-radius: 8px;
  font-size: 15px;
  font-family: inherit;
}

.date-input:focus {
  outline: none;
  border-color: #2E7D32;
  box-shadow: 0 0 0 3px rgba(46,125,50,.12);
}

/* 期間フィルタ */
.period-filter {
  display: flex;
  gap: 8px;
  margin-bottom: 14px;
}

.period-btn {
  flex: 1;
  padding: 8px 0;
  border: 1px solid #d0d0d0;
  border-radius: 8px;
  background: #fff;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  color: #555;
  transition: all .15s;
}

.period-btn.active {
  background: #2E7D32;
  color: #fff;
  border-color: #2E7D32;
}

/* ログなし */
.empty-logs {
  text-align: center;
  padding: 40px 16px;
  color: #777;
}

.empty-logs p {
  margin: 0 0 16px;
  font-size: 14px;
}

/* ログ一覧 */
.log-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.log-item {
  background: #fff;
  border-radius: 10px;
  padding: 14px 16px;
  box-shadow: 0 1px 3px rgba(0,0,0,.07);
  display: flex;
  align-items: center;
  gap: 12px;
}

.log-date {
  font-size: 12px;
  color: #666;
  white-space: nowrap;
  min-width: 90px;
}

.log-body {
  flex: 1;
  min-width: 0;
}

.log-weight {
  font-size: 15px;
  font-weight: 700;
  margin-bottom: 2px;
}

.weight-value {
  color: #2E7D32;
}

.unit {
  font-size: 12px;
  font-weight: 400;
  margin-left: 2px;
  color: #555;
}

.no-data {
  font-size: 13px;
  color: #bbb;
  font-weight: 400;
}

.log-memo {
  font-size: 12px;
  color: #777;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.log-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.photo-badge {
  font-size: 18px;
  color: #78909c;
  line-height: 1;
}

.edit-link {
  font-size: 13px;
  color: #2E7D32;
  text-decoration: none;
  padding: 5px 10px;
  border: 1px solid #c8e6c9;
  border-radius: 6px;
  white-space: nowrap;
}

/* 共通 btn */
.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 12px 24px;
  border-radius: 8px;
  font-size: 15px;
  font-weight: 600;
  cursor: pointer;
  border: none;
  text-decoration: none;
}

.btn-primary {
  background: #2E7D32;
  color: #fff;
}
</style>
