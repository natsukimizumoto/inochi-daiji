<template>
  <div class="auth-layout">
    <div class="auth-brand">
      <img src="/favicon.png" alt="いのちだいじ" class="brand-icon" />
      <span class="brand-name">いのちだいじ</span>
    </div>
    <main class="auth-main">
      <slot />
    </main>
  </div>
</template>

<style>
*, *::before, *::after { box-sizing: border-box; }
html, body {
  margin: 0;
  padding: 0;
  font-family: -apple-system, BlinkMacSystemFont, 'Hiragino Sans', 'Yu Gothic UI', sans-serif;
  background: #F0F7F0;
  color: #212121;
  -webkit-font-smoothing: antialiased;
}
</style>

<style scoped>
.auth-layout {
  min-height: 100dvh;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 24px 16px;
}

.auth-brand {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 32px;
}

.brand-icon {
  width: 40px;
  height: 40px;
  border-radius: 10px;
}

.brand-name {
  font-size: 20px;
  font-weight: 700;
  color: #2E7D32;
}

.auth-main {
  width: 100%;
  max-width: 400px;
}
</style>
