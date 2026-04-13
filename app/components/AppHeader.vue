<script setup lang="ts">
import { useDogStore } from '~/composables/useDogStore'
import { useDogModal } from '~/composables/useDogModal'

const { dogs, selectedDogId, selectedDog, selectDog } = useDogStore()
const { open: openModal } = useDogModal()

const onSelectChange = (e: Event) => {
  selectDog((e.target as HTMLSelectElement).value)
}
</script>

<template>
  <header class="app-header">
    <NuxtLink to="/" class="app-name">いのちだいじ</NuxtLink>

    <div class="header-right">
      <template v-if="dogs.length > 0">
        <select
          :value="selectedDogId"
          @change="onSelectChange"
          class="dog-select"
          aria-label="犬を選択"
        >
          <option v-for="d in dogs" :key="d.id" :value="d.id">{{ d.name }}</option>
        </select>
        <button
          class="icon-btn"
          title="プロフィールを編集"
          @click="openModal(selectedDogId)"
        >
          <span class="material-icons">edit</span>
        </button>
      </template>
      <button
        class="icon-btn add-dog-btn"
        title="犬を追加"
        @click="openModal()"
      >
        <span class="material-icons">add</span>
      </button>
    </div>
  </header>
</template>

<style scoped>
.app-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 16px;
  height: 56px;
  background: #2E7D32;
  color: #fff;
  position: sticky;
  top: 0;
  z-index: 100;
  box-shadow: 0 2px 4px rgba(0,0,0,.15);
}

.app-name {
  font-size: 17px;
  font-weight: 700;
  color: #fff;
  text-decoration: none;
  letter-spacing: .02em;
}

.header-right {
  display: flex;
  align-items: center;
  gap: 8px;
}

.dog-select {
  padding: 5px 8px;
  border-radius: 6px;
  border: 1px solid rgba(255,255,255,.4);
  background: rgba(255,255,255,.15);
  color: #fff;
  font-size: 14px;
  cursor: pointer;
  max-width: 140px;
}

.dog-select option {
  background: #2E7D32;
  color: #fff;
}

.icon-btn {
  padding: 5px 8px;
  border: 1px solid rgba(255,255,255,.4);
  border-radius: 6px;
  background: rgba(255,255,255,.15);
  color: #fff;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
}

.icon-btn .material-icons {
  font-size: 20px;
  line-height: 1;
}

.icon-btn:hover {
  background: rgba(255,255,255,.3);
}
</style>
