<script setup lang="ts">
import { useDogStore } from '~/composables/useDogStore'
import { useAuthStore } from '~/stores/auth'

const { loadDogs, initialized } = useDogStore()
const auth = useAuthStore()

onMounted(async () => {
  await auth.init()
  if (!initialized.value) {
    await loadDogs()
  }
})

const handleSignOut = async () => {
  await auth.signOut()
  navigateTo('/login')
}
</script>

<template>
  <div class="layout">
    <AppHeader />
    <DogProfileModal />
    <main class="main-content">
      <slot />
    </main>
    <nav class="bottom-nav">
      <NuxtLink to="/" class="nav-item" active-class="nav-active" exact>
        <span class="material-icons nav-icon">home</span>
        <span class="nav-label">ダッシュボード</span>
      </NuxtLink>
      <NuxtLink to="/history" class="nav-item" active-class="nav-active">
        <span class="material-icons nav-icon">history</span>
        <span class="nav-label">履歴</span>
      </NuxtLink>
      <button class="nav-item nav-btn" @click="handleSignOut" title="ログアウト">
        <span class="material-icons nav-icon">logout</span>
        <span class="nav-label">ログアウト</span>
      </button>
    </nav>
  </div>
</template>

<style>
/* グローバルリセット */
*, *::before, *::after {
  box-sizing: border-box;
}

html, body {
  margin: 0;
  padding: 0;
  font-family: -apple-system, BlinkMacSystemFont, 'Hiragino Sans', 'Yu Gothic UI', sans-serif;
  background: #F5F5F0;
  color: #212121;
  -webkit-font-smoothing: antialiased;
}

a {
  color: inherit;
}
</style>

<style scoped>
.layout {
  display: flex;
  flex-direction: column;
  min-height: 100dvh;
}

.main-content {
  flex: 1;
  padding: 16px;
  padding-bottom: 72px; /* bottom nav の高さ分 */
  max-width: 560px;
  width: 100%;
  margin: 0 auto;
}

.bottom-nav {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  height: 60px;
  background: #fff;
  border-top: 1px solid #e0e0e0;
  display: flex;
  z-index: 100;
}

.nav-item {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-decoration: none;
  color: #888;
  font-size: 11px;
  gap: 2px;
  transition: color .15s;
}

.nav-btn {
  background: none;
  border: none;
  cursor: pointer;
  padding: 0;
  font-family: inherit;
}

.nav-item.nav-active {
  color: #2E7D32;
}

.nav-icon {
  font-size: 22px;
  line-height: 1;
}

.nav-label {
  font-size: 10px;
  font-weight: 500;
}
</style>
