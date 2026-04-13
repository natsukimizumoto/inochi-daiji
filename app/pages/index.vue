<script setup lang="ts">
definePageMeta({ ssr: false, layout: 'default' })

import { db, type DailyLog } from '~/composables/useDb'
import { useDogStore } from '~/composables/useDogStore'
import { useDogModal } from '~/composables/useDogModal'
import { useJst } from '~/composables/useJst'
import { useWeightValidation } from '~/composables/useWeightValidation'
import { v4 as uuidv4 } from 'uuid'

const { selectedDogId, selectedDog, dogs } = useDogStore()
const { open: openDogModal } = useDogModal()
const { todayJst, formatJp, lastNDays, formatShort } = useJst()
const { validateWeight } = useWeightValidation()

const today = todayJst()

// ── 今日のログ ──
const todayLog = ref<DailyLog | null>(null)
const weight = ref('')
const memo = ref('')
const formError = ref('')
const saveStatus = ref<'idle' | 'saving' | 'saved'>('idle')

const loadTodayLog = async () => {
  if (!selectedDogId.value) { todayLog.value = null; return }
  const log = await db.daily_logs
    .where('[dogId+logDate]')
    .equals([selectedDogId.value, today])
    .first()
  todayLog.value = log ?? null
  if (log) {
    weight.value = log.weight != null ? String(log.weight) : ''
    memo.value = log.memo ?? ''
  } else {
    weight.value = ''
    memo.value = ''
  }
}

const saveLog = async () => {
  formError.value = ''
  if (!selectedDogId.value) return

  const vd = validateWeight(weight.value)
  if (!vd.ok) { formError.value = vd.message; return }

  saveStatus.value = 'saving'
  const nowIso = new Date().toISOString()

  const existing = await db.daily_logs
    .where('[dogId+logDate]')
    .equals([selectedDogId.value, today])
    .first()

  if (existing) {
    await db.daily_logs.update(existing.id, {
      weight: vd.value,
      memo: memo.value.trim() || undefined,
      updatedAt: nowIso
    })
  } else {
    await db.daily_logs.add({
      id: uuidv4(),
      dogId: selectedDogId.value,
      logDate: today,
      weight: vd.value,
      memo: memo.value.trim() || undefined,
      createdAt: nowIso,
      updatedAt: nowIso
    })
  }

  await loadTodayLog()
  await loadChartData()
  saveStatus.value = 'saved'
  setTimeout(() => { saveStatus.value = 'idle' }, 2000)
}

// ── 体重グラフ（直近7日） ──
const chartLabels = ref<string[]>([])
const chartData = ref<(number | null)[]>([])

const loadChartData = async () => {
  if (!selectedDogId.value) {
    chartLabels.value = []
    chartData.value = []
    return
  }
  const days = lastNDays(7)
  const fromDate = days[0]
  const toDate = days[days.length - 1]

  const logs = await db.daily_logs
    .where('dogId').equals(selectedDogId.value)
    .filter(l => l.logDate >= fromDate && l.logDate <= toDate)
    .toArray()

  const logMap = new Map(logs.map(l => [l.logDate, l.weight ?? null]))

  chartLabels.value = days.map(d => formatShort(d))
  chartData.value = days.map(d => logMap.get(d) ?? null)
}

// ── 初期化 ──
onMounted(async () => {
  await loadTodayLog()
  await loadChartData()
})

watch(selectedDogId, async () => {
  await loadTodayLog()
  await loadChartData()
})

const hasWeight = computed(() => todayLog.value?.weight != null)
const hasMemo = computed(() => !!todayLog.value?.memo)
const hasAnyLog = computed(() => hasWeight.value || hasMemo.value)
const chartHasData = computed(() => chartData.value.some(v => v != null))
</script>

<template>
  <div class="dashboard">

    <!-- 犬未登録 -->
    <div v-if="dogs.length === 0" class="empty-state">
      <span class="material-icons empty-icon">pets</span>
      <p class="empty-title">まだ犬が登録されていません</p>
      <p class="empty-desc">愛犬を登録して健康記録をはじめましょう</p>
      <button class="btn btn-primary" @click="openDogModal()">犬を登録する</button>
    </div>

    <template v-else-if="selectedDog">
      <!-- 今日の日付 -->
      <p class="today-label">{{ formatJp(today) }}</p>

      <!-- 今日のログカード -->
      <section class="card today-card">
        <div class="card-header">
          <h2 class="card-title">今日のログ</h2>
          <NuxtLink
            v-if="todayLog"
            :to="`/logs/${today}?dogId=${selectedDogId}`"
            class="detail-link"
          >
            詳細・写真 →
          </NuxtLink>
        </div>

        <div class="form-group">
          <label class="form-label">体重 (kg)</label>
          <input
            v-model="weight"
            type="number"
            inputmode="decimal"
            step="0.01"
            min="0.1"
            max="30"
            placeholder="例: 3.25"
            class="form-input"
          />
        </div>

        <div class="form-group">
          <label class="form-label">メモ</label>
          <textarea
            v-model="memo"
            rows="2"
            placeholder="体調・食欲など（任意）"
            class="form-textarea"
          />
        </div>

        <div v-if="formError" class="form-error">{{ formError }}</div>

        <button
          class="btn btn-primary btn-full"
          @click="saveLog"
          :disabled="saveStatus === 'saving'"
        >
          <template v-if="saveStatus === 'saving'">保存中…</template>
          <template v-else-if="saveStatus === 'saved'">✓ 保存しました</template>
          <template v-else>{{ todayLog ? '更新する' : '今日のログを保存' }}</template>
        </button>
      </section>

      <!-- 体重グラフ -->
      <section class="card chart-card">
        <h2 class="card-title">体重推移（直近7日）</h2>
        <template v-if="chartHasData">
          <WeightChart
            :labels="chartLabels"
            :data="chartData"
            :target-min="selectedDog.targetMin"
            :target-max="selectedDog.targetMax"
          />
        </template>
        <p v-else class="chart-empty">体重データがありません</p>
      </section>
    </template>
  </div>
</template>

<style scoped>
.dashboard {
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
  margin: 0 0 8px;
}

.empty-desc {
  font-size: 14px;
  color: #666;
  margin: 0 0 24px;
}

.today-label {
  font-size: 13px;
  color: #777;
  margin: 0 0 12px;
}

.card {
  background: #fff;
  border-radius: 12px;
  padding: 16px;
  margin-bottom: 14px;
  box-shadow: 0 1px 4px rgba(0,0,0,.08);
}

.card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
}

.card-title {
  font-size: 15px;
  font-weight: 700;
  margin: 0 0 12px;
}

.card-header .card-title {
  margin: 0;
}

.detail-link {
  font-size: 13px;
  color: #2E7D32;
  text-decoration: none;
}

.form-group {
  margin-bottom: 12px;
}

.form-label {
  display: block;
  font-size: 12px;
  font-weight: 600;
  color: #555;
  margin-bottom: 5px;
}

.form-input {
  width: 100%;
  padding: 10px 12px;
  border: 1px solid #ddd;
  border-radius: 8px;
  font-size: 16px;
  transition: border-color .15s;
  -webkit-appearance: none;
}

.form-input:focus {
  outline: none;
  border-color: #2E7D32;
  box-shadow: 0 0 0 3px rgba(46,125,50,.12);
}

.form-textarea {
  width: 100%;
  padding: 10px 12px;
  border: 1px solid #ddd;
  border-radius: 8px;
  font-size: 15px;
  font-family: inherit;
  resize: vertical;
  transition: border-color .15s;
}

.form-textarea:focus {
  outline: none;
  border-color: #2E7D32;
  box-shadow: 0 0 0 3px rgba(46,125,50,.12);
}

.form-error {
  font-size: 13px;
  color: #c0392b;
  margin-bottom: 10px;
}

.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 12px 20px;
  border-radius: 8px;
  font-size: 15px;
  font-weight: 600;
  cursor: pointer;
  border: none;
  transition: background .15s, opacity .15s;
}

.btn:disabled {
  opacity: .55;
  cursor: default;
}

.btn-primary {
  background: #2E7D32;
  color: #fff;
}

.btn-primary:hover:not(:disabled) {
  background: #256428;
}

.btn-full {
  width: 100%;
}

.chart-card .card-title {
  margin-bottom: 14px;
}

.chart-empty {
  text-align: center;
  color: #999;
  font-size: 13px;
  padding: 24px 0;
}
</style>
