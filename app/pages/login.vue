<script setup lang="ts">
definePageMeta({ layout: 'auth', ssr: false })

import { useAuthStore } from '~/stores/auth'

const auth = useAuthStore()
const router = useRouter()

const email = ref('')
const password = ref('')
const error = ref('')
const loading = ref(false)

const handleSubmit = async () => {
  error.value = ''
  if (!email.value || !password.value) {
    error.value = 'メールアドレスとパスワードを入力してください'
    return
  }

  loading.value = true
  try {
    await auth.signIn(email.value, password.value)
    router.push('/')
  } catch (e: any) {
    error.value = e.message?.includes('Invalid login credentials')
      ? 'メールアドレスまたはパスワードが正しくありません'
      : 'ログインに失敗しました。しばらくしてから再試行してください'
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="auth-card">
    <h1 class="auth-title">ログイン</h1>

    <form class="auth-form" @submit.prevent="handleSubmit">
      <div class="form-group">
        <label class="form-label">メールアドレス</label>
        <input
          v-model="email"
          type="email"
          class="form-input"
          placeholder="example@email.com"
          autocomplete="email"
          :disabled="loading"
        />
      </div>

      <div class="form-group">
        <label class="form-label">パスワード</label>
        <input
          v-model="password"
          type="password"
          class="form-input"
          placeholder="パスワードを入力"
          autocomplete="current-password"
          :disabled="loading"
        />
      </div>

      <div v-if="error" class="form-error">
        <span class="material-icons error-icon">error_outline</span>
        {{ error }}
      </div>

      <button type="submit" class="btn-submit" :disabled="loading">
        {{ loading ? 'ログイン中…' : 'ログインする' }}
      </button>
    </form>

    <p class="auth-footer">
      アカウントをお持ちでない方は
      <NuxtLink to="/signup" class="auth-link">新規登録</NuxtLink>
    </p>
  </div>
</template>

<style scoped>
.auth-card {
  background: #fff;
  border-radius: 16px;
  padding: 32px 28px;
  box-shadow: 0 2px 16px rgba(0,0,0,.08);
}

.auth-title {
  font-size: 22px;
  font-weight: 700;
  margin: 0 0 24px;
  color: #1a1a1a;
}

.auth-form {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.form-label {
  font-size: 13px;
  font-weight: 600;
  color: #444;
}

.form-input {
  padding: 11px 14px;
  border: 1px solid #d0d0d0;
  border-radius: 8px;
  font-size: 15px;
  transition: border-color .15s;
  width: 100%;
}

.form-input:focus {
  outline: none;
  border-color: #2E7D32;
  box-shadow: 0 0 0 3px rgba(46,125,50,.12);
}

.form-input:disabled {
  background: #f5f5f5;
}

.form-error {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 10px 12px;
  background: #fdecea;
  border: 1px solid #f5c6c6;
  border-radius: 8px;
  font-size: 13px;
  color: #c0392b;
}

.error-icon {
  font-size: 16px;
  flex-shrink: 0;
}

.btn-submit {
  padding: 13px;
  background: #2E7D32;
  color: #fff;
  border: none;
  border-radius: 8px;
  font-size: 16px;
  font-weight: 600;
  cursor: pointer;
  transition: background .15s, opacity .15s;
  margin-top: 4px;
}

.btn-submit:hover:not(:disabled) {
  background: #256428;
}

.btn-submit:disabled {
  opacity: .6;
  cursor: default;
}

.auth-footer {
  margin: 20px 0 0;
  font-size: 13px;
  color: #666;
  text-align: center;
}

.auth-link {
  color: #2E7D32;
  font-weight: 600;
  text-decoration: none;
}

.auth-link:hover {
  text-decoration: underline;
}
</style>
