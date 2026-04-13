<script setup lang="ts">
import {
  Chart,
  LineController,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Tooltip,
  Filler
} from 'chart.js'

Chart.register(LineController, CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Filler)

const props = defineProps<{
  labels: string[]         // X軸ラベル ("M/D" 形式)
  data: (number | null)[]  // 欠損は null
  targetMin?: number
  targetMax?: number
}>()

const canvasRef = ref<HTMLCanvasElement | null>(null)
let chart: Chart | null = null

const buildChart = () => {
  if (!canvasRef.value) return
  chart?.destroy()

  const hasData = props.data.some(v => v != null)

  // Y軸の範囲を計算
  const values = props.data.filter((v): v is number => v != null)
  const allValues = [...values]
  if (props.targetMin != null) allValues.push(props.targetMin)
  if (props.targetMax != null) allValues.push(props.targetMax)

  const minVal = allValues.length ? Math.min(...allValues) : 0
  const maxVal = allValues.length ? Math.max(...allValues) : 10
  const pad = Math.max((maxVal - minVal) * 0.2, 0.5)

  const datasets: any[] = [
    {
      label: '体重 (kg)',
      data: props.data,
      borderColor: '#2E7D32',
      backgroundColor: 'rgba(46,125,50,.08)',
      tension: 0.25,
      pointRadius: props.data.map(v => (v != null ? 5 : 0)),
      pointHoverRadius: 7,
      pointBackgroundColor: '#2E7D32',
      fill: true,
      spanGaps: true
    }
  ]

  if (props.targetMin != null) {
    datasets.push({
      label: '目標下限',
      data: props.labels.map(() => props.targetMin!),
      borderColor: 'rgba(255,152,0,.6)',
      borderDash: [5, 4],
      borderWidth: 1.5,
      pointRadius: 0,
      fill: false,
      spanGaps: true
    })
  }

  if (props.targetMax != null) {
    datasets.push({
      label: '目標上限',
      data: props.labels.map(() => props.targetMax!),
      borderColor: 'rgba(244,67,54,.5)',
      borderDash: [5, 4],
      borderWidth: 1.5,
      pointRadius: 0,
      fill: false,
      spanGaps: true
    })
  }

  chart = new Chart(canvasRef.value, {
    type: 'line',
    data: { labels: props.labels, datasets },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: ctx =>
              ctx.datasetIndex === 0
                ? ctx.raw != null
                  ? `${ctx.raw}kg`
                  : '記録なし'
                : `${ctx.dataset.label}: ${ctx.raw}kg`
          }
        }
      },
      scales: {
        x: {
          grid: { color: 'rgba(0,0,0,.06)' },
          ticks: { font: { size: 11 } }
        },
        y: {
          min: hasData ? Math.max(0, minVal - pad) : 0,
          max: hasData ? maxVal + pad : 10,
          grid: { color: 'rgba(0,0,0,.06)' },
          ticks: {
            font: { size: 11 },
            callback: v => `${parseFloat(Number(v).toFixed(2))}kg`
          }
        }
      }
    }
  })
}

onMounted(buildChart)

watch(
  () => [props.labels, props.data, props.targetMin, props.targetMax],
  buildChart,
  { deep: true }
)

onUnmounted(() => chart?.destroy())
</script>

<template>
  <div class="chart-wrapper">
    <canvas ref="canvasRef" />
  </div>
</template>

<style scoped>
.chart-wrapper {
  height: 180px;
  position: relative;
}
</style>
