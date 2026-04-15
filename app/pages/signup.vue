<script setup lang="ts">
definePageMeta({ layout: 'auth', ssr: false })

import { useAuthStore } from '~/stores/auth'

const auth = useAuthStore()
const router = useRouter()

const name = ref('')
const email = ref('')
const password = ref('')
const passwordConfirm = ref('')
const error = ref('')
const success = ref(false)
const loading = ref(false)

const validate = (): string | null => {
  if (!name.value.trim()) return '名前を入力してください'
  if (!email.value) return 'メールアドレスを入力してください'
  if (password.value.length < 8) return 'パスワードは8文字以上で入力してください'
  if (password.value !== passwordConfirm.value) return 'パスワードが一致しません'
  return null
}

const handleSubmit = async () => {
  error.value = ''
  const validationError = validate()
  if (validationError) { error.value = validationError; return }

  loading.value = true
  try {
    await auth.signUp(email.value, password.value, name.value.trim())
    success.value = true
  } catch (e: any) {
    error.value = e.message?.includes('already registered')
      ? 'このメールアドレスはすでに登録されています'
      : '登録に失敗しました。しばらくしてから再試行してください'
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="auth-card">

    <!-- 登録完了 -->
    <template v-if="success">
      <div class="success-state">
        <span class="material-icons success-icon">mark_email_read</span>
        <h2 class="success-title">確認メールを送信しました</h2>
        <p class="success-desc">
          {{ email }} に確認メールを送信しました。<br>
          メール内のリンクをクリックして登録を完了してください。
        </p>
        <NuxtLink to="/login" class="btn-submit" style="display:block; text-align:center; text-decoration:none;">
          ログイン画面へ
        </NuxtLink>
      </div>
    </template>

    <!-- 登録フォーム -->
    <template v-else>
      <h1 class="auth-title">アカウント作成</h1>

      <form class="auth-form" @submit.prevent="handleSubmit">
        <div class="form-group">
          <label class="form-label">名前</label>
          <input
            v-model="name"
            type="text"
            class="form-input"
            placeholder="例: 山田 太郎"
            autocomplete="name"
            maxlength="50"
            :disabled="loading"
          />
        </div>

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
          <label class="form-label">パスワード <span class="hint">（8文字以上）</span></label>
          <input
            v-model="password"
            type="password"
            class="form-input"
            placeholder="8文字以上"
            autocomplete="new-password"
            :disabled="loading"
          />
        </div>

        <div class="form-group">
          <label class="form-label">パスワード（確認）</label>
          <input
            v-model="passwordConfirm"
            type="password"
            class="form-input"
            placeholder="もう一度入力"
            autocomplete="new-password"
            :disabled="loading"
          />
        </div>

        <div v-if="error" class="form-error">
          <span class="material-icons error-icon">error_outline</span>
          {{ error }}
        </div>

        <button type="submit" class="btn-submit" :disabled="loading">
          {{ loading ? '登録中…' : '登録する' }}
        </button>
      </form>

      <p class="auth-footer">
        すでにアカウントをお持ちの方は
        <NuxtLink to="/login" class="auth-link">ログイン</NuxtLink>
      </p>
    </template>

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

.hint {
  font-size: 11px;
  font-weight: 400;
  color: #888;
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

/* 登録完了 */
.success-state {
  text-align: center;
}

.success-icon {
  font-size: 52px;
  color: #2E7D32;
  display: block;
  margin-bottom: 16px;
}

.success-title {
  font-size: 18px;
  font-weight: 700;
  margin: 0 0 12px;
}

.success-desc {
  font-size: 14px;
  color: #555;
  line-height: 1.7;
  margin: 0 0 24px;
}
</style>
