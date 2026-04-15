# いのちだいじ

## 犬の健康を"履歴"で守るヘルスログSaaS

**対象フェーズ：Phase1（公開運用フェーズ）**

---

# 1. 本ドキュメントの目的

本ドキュメントは、Phase1における設計方針・技術選定理由・データ設計・公開運用前提での拡張戦略を明文化することを目的とする。

Phase1は、Phase0で成立した**「続く記録」の体験を維持**しながら、実際の日常利用および公開運用に耐える構造へ段階的に拡張するフェーズである。

そのため、Phase0で意図的に除外した以下を導入する：
- 認証
- サーバー保存
- クラウド画像保存
- 共有の基本構造

ただし、過剰な多機能化は避け、**「続くこと」と「公開運用に耐えること」の両立**を最優先とする。

---

# 2. Phase1の設計思想

## 2.1 優先順位

Phase1で最も重要なのは以下である：

1. **Phase0で成立した「続く記録」体験を壊さないこと**
   - 1分以内で入力が完結すること
   - 未入力項目があっても保存・表示が破綻しないこと
   - ダッシュボード起点で最短2タップ以内の操作性を維持

2. **公開運用に必要な基盤を成立させること**
   - ユーザー認証と永続保存
   - 複数端末から継続利用できる状態
   - クラウド画像保存

3. **体重以外の健康状態も記録できるようにすること**
   - 食事記録（内容・回数）
   - 排泄記録（状態・回数）
   - 写真記録（複数枚）

4. **将来的な共有・分析機能へ自然に拡張できる構造にすること**
   - 共有の基本構造（メンバー・権限）
   - スケジュール管理
   - 記録者情報の保持

---

## 2.2 Phase0からの主な変更点

### 追加される機能
- ユーザー認証（サインアップ・ログイン）
- サーバー側でのデータ永続化
- クラウドストレージへの画像保存
- 食事・排泄記録
- 複数枚の写真添付
- スケジュール管理（通院・トリミング等）
- メンバー招待・権限管理
- 記録者情報の保存

### 維持される体験
- シンプルな入力UI
- 未入力項目の許容
- ダッシュボード中心の導線
- 通知や強制に依存しない設計

---

## 2.3 あえてやらないこと（スコープ管理）

Phase1では以下を実装しない：

- 健康状態の自動分析
- 異常値検知
- 通知 / リマインド
- PDF / CSVエクスポート
- 幼稚園 / 病院 / トリマー等の外部関係者共有
- 高度な権限制御
- 監査ログ / 変更履歴管理
- 外部サービス連携

これらは公開運用後のプロダクト拡張要素であり、**Phase2以降へ切り出す**。

---

# 3. 技術スタック

## 3.1 フロントエンド

- **フレームワーク**：Nuxt 3（Vue 3）
- **言語**：TypeScript
- **状態管理**：Pinia

### 技術選定理由

**Nuxt 3**
- Phase0から継続して利用できる
- UI実装速度が高い
- CSR中心で始めつつ、将来的なSSR対応も視野に入れられる
- 認証導入後も画面遷移と状態管理を整理しやすい

**Pinia**
- 認証状態、選択中の犬、UI状態などを整理しやすい
- サーバーデータとUI状態を分離しやすい
- Phase0より状態管理の責務が増えるため導入価値が高まる

---

## 3.2 バックエンド（Supabase）

- **BaaS**：Supabase
- **認証**：Supabase Auth（メール/パスワード）
- **データベース**：Supabase PostgreSQL + RLS（Row Level Security）
- **画像保存**：Supabase Storage
- **クライアント**：`@supabase/supabase-js`

### 技術選定理由

- 認証・DB・ストレージ・権限制御をひとつのプラットフォームで賄える
- Laravelバックエンドを別途用意せずに公開運用基盤を成立させられる
- RLSによりサーバーサイドコードなしでユーザーデータを安全に分離できる
- Supabase StorageはS3互換で、将来的な移行コストが低い
- 無料枠でMVP検証が可能であり、スケール時に段階的にコスト調整できる

### Supabase 構成方針

- **RLS（Row Level Security）** をすべてのテーブルに適用
  - ユーザーは自分が所有または共有された犬のデータのみ参照・編集できる
- **Auth** はメール/パスワード認証のみ（Phase1）
  - OAuth（Google等）はPhase2以降で追加を検討
- **Storage** は `dog-photos` バケットを作成し、ログごとにフォルダ管理

---

## 3.3 グラフ可視化

- **ライブラリ**：Chart.js

### 技術選定理由

- Phase0から継続利用できる
- 7日 / 30日単位などの表示拡張にも対応しやすい
- 過度な分析UIを作らず、シンプルな可視化に留められる

---

# 4. データ設計

## 4.1 エンティティ定義

### users（ユーザー）

| カラム        | 型      | 説明                |
|---------------|---------|---------------------|
| id            | UUID    | ユーザーID（主キー） |
| name          | String  | ユーザー名           |
| email         | String  | メールアドレス（一意） |
| password_hash | String  | パスワードハッシュ    |
| created_at    | DateTime| 作成日時             |
| updated_at    | DateTime| 更新日時             |

---

### dogs（愛犬プロフィール）

| カラム         | 型      | 必須 | 説明                       |
|----------------|---------|------|----------------------------|
| id             | UUID    | ✓    | 犬ID（主キー）              |
| owner_user_id  | UUID    | ✓    | 所有者ユーザーID（外部キー） |
| name           | String  | ✓    | 犬の名前                    |
| birthday       | Date    |      | 誕生日                      |
| breed          | String  |      | 犬種                        |
| memo           | Text    |      | メモ                        |
| target_min     | Decimal |      | 目標体重（最小）            |
| target_max     | Decimal |      | 目標体重（最大）            |
| created_at     | DateTime| ✓    | 作成日時                    |
| updated_at     | DateTime| ✓    | 更新日時                    |

---

### daily_logs（日次健康ログ）

| カラム         | 型      | 必須 | 説明                              |
|----------------|---------|------|-----------------------------------|
| id             | UUID    | ✓    | ログID（主キー）                   |
| dog_id         | UUID    | ✓    | 犬ID（外部キー）                   |
| log_date       | Date    | ✓    | 記録日（YYYY-MM-DD / JST）         |
| weight         | Decimal |      | 体重（kg、小数点第2位まで）         |
| memo           | Text    |      | 状態メモ                           |
| food           | String  |      | 食事内容                           |
| feeding_count  | Integer |      | 食事回数                           |
| poop_status    | String  |      | 便の状態（選択式）                  |
| poop_count     | Integer |      | 排泄回数                           |
| created_by     | UUID    | ✓    | 記録者ユーザーID（外部キー）        |
| created_at     | DateTime| ✓    | 作成日時                           |
| updated_at     | DateTime| ✓    | 更新日時                           |

**制約**：
- UNIQUE(dog_id, log_date) - 同一犬・同一日付のログは1件のみ

---

### photos（写真）

| カラム        | 型      | 必須 | 説明                          |
|---------------|---------|------|-------------------------------|
| id            | UUID    | ✓    | 写真ID（主キー）               |
| daily_log_id  | UUID    | ✓    | 日次ログID（外部キー）          |
| image_url     | String  | ✓    | 画像URL（クラウドストレージ）   |
| storage_key   | String  | ✓    | ストレージキー                  |
| mime_type     | String  | ✓    | MIMEタイプ（image/jpeg等）      |
| size          | Integer | ✓    | ファイルサイズ（バイト）        |
| created_at    | DateTime| ✓    | 作成日時                       |

---

### schedules（スケジュール）

| カラム        | 型      | 必須 | 説明                                |
|---------------|---------|------|-------------------------------------|
| id            | UUID    | ✓    | スケジュールID（主キー）             |
| dog_id        | UUID    | ✓    | 犬ID（外部キー）                     |
| date          | Date    | ✓    | 予定日                               |
| type          | String  | ✓    | 種別（通院・トリミング・ワクチン等） |
| memo          | Text    |      | メモ                                 |
| created_at    | DateTime| ✓    | 作成日時                             |
| updated_at    | DateTime| ✓    | 更新日時                             |

---

### members（共有メンバー）

| カラム        | 型      | 必須 | 説明                          |
|---------------|---------|------|-------------------------------|
| id            | UUID    | ✓    | メンバーID（主キー）           |
| dog_id        | UUID    | ✓    | 犬ID（外部キー）               |
| user_id       | UUID    | ✓    | ユーザーID（外部キー）         |
| role          | String  | ✓    | 権限（editor / viewer）        |
| created_at    | DateTime| ✓    | 作成日時                       |
| updated_at    | DateTime| ✓    | 更新日時                       |

**制約**：
- UNIQUE(dog_id, user_id) - 同一犬に対して同一ユーザーは1レコードのみ

---

## 4.2 データ整合性ルール

### 日次ログの一意性
- 同一犬・同一日付のログは**1件のみ**
- DB制約：`UNIQUE(dog_id, log_date)`
- UI制御：既存ログがある場合は新規作成ではなく編集に誘導

### 体重バリデーション
- 0以下は不可
- 上限は現実的範囲（例：0.1〜30.0kg）
- 小数点第2位まで許可（0.01kg単位 = 10g単位）
- 単位はkgに統一

### 数値項目のバリデーション
- 食事回数・便回数など数値項目は**負の値を許容しない**
- 0以上の整数のみ

### 便の状態
- 選択式を基本とし、入力揺れを抑える
- 選択肢例：正常 / やや軟便 / 軟便 / 下痢 / 便秘

### 未入力項目の扱い
- **未入力項目があっても保存可能**
- 体重・食事・便などすべて任意入力
- 継続性を損なわないことを優先

---

# 5. 日付設計

## 5.1 基本方針

- **日付形式**：YYYY-MM-DD
- **タイムゾーン**：JST（Asia/Tokyo）固定
- **日付境界**：00:00〜23:59（JST）
- **時刻保持**：健康ログ本体には保持しない（日単位管理）

## 5.2 理由

- Phase0との整合を保つため
- 日単位での健康記録という設計を維持するため
- タイムゾーン起因のズレを防ぐため

スケジュールについても日付基準で扱い、必要に応じて将来時刻拡張可能な構造とする。

---

# 6. 写真設計

## 6.1 Phase1仕様

- **1ログあたり複数枚添付可能**
- 対応形式：jpg / png
- 画像はクラウドストレージへ保存
- アプリ側は画像本体ではなく**参照情報（URL・storageKey）を保持**
- 日次ログ詳細および履歴一覧から写真有無を確認できる

## 6.2 Phase0からの変更

| 項目           | Phase0               | Phase1                     |
|----------------|----------------------|----------------------------|
| 保存先         | IndexedDB（ローカル） | クラウドストレージ（S3等） |
| データ構造     | blob直接保存         | URL・storageKeyで参照      |
| 添付枚数       | 1枚                  | 複数枚                     |

## 6.3 設計方針

- 画像本体と日次ログ本体を分離し、将来的な拡張に耐える構造とする
- 将来的には診断書や証明書等の添付にも拡張可能な構造を想定する

---

# 7. 権限設計

## 7.1 権限モデル

Phase1では**2段階の権限**を設定：

| 権限      | 説明                               |
|-----------|------------------------------------|
| editor    | 記録の追加・編集・削除が可能        |
| viewer    | 閲覧のみ可能（編集・削除不可）      |

## 7.2 制御対象

- 日次ログの作成・編集・削除
- スケジュールの作成・編集・削除
- 犬プロフィールの編集
- メンバー管理（所有者のみ）

## 7.3 記録者情報

- すべての日次ログに`created_by`を保持
- 履歴一覧で「誰が記録したか」を表示できる
- 複数人での利用を想定した透明性を確保

---

# 8. ディレクトリ構成

```
/
├── pages/
│   ├── index.vue                 # ダッシュボード
│   ├── login.vue                 # ログイン
│   ├── signup.vue                # サインアップ
│   ├── logs/
│   │   └── [date].vue            # 日次ログ入力・編集
│   ├── history.vue               # 履歴一覧
│   ├── schedule.vue              # スケジュール管理
│   └── members.vue               # メンバー管理
│
├── components/
│   ├── DogSelector.vue           # 犬選択
│   ├── DailyLogForm.vue          # 日次ログフォーム
│   ├── WeightChart.vue           # 体重グラフ
│   ├── EmptyState.vue            # 空状態表示
│   ├── ScheduleList.vue          # スケジュール一覧
│   ├── MemberList.vue            # メンバー一覧
│   └── PhotoUploader.vue         # 写真アップローダー
│
├── composables/
│   ├── useAuth.ts                # 認証ロジック
│   ├── useDogs.ts                # 犬データ操作
│   ├── useDailyLogs.ts           # 日次ログ操作
│   ├── useSchedules.ts           # スケジュール操作
│   ├── useMembers.ts             # メンバー操作
│   └── usePhotos.ts              # 写真操作
│
├── stores/
│   ├── auth.ts                   # 認証状態管理
│   └── app.ts                    # アプリケーション状態
│
├── lib/
│   ├── date.ts                   # 日付ユーティリティ
│   ├── image.ts                  # 画像処理
│   └── validation.ts             # バリデーション
│
└── types/
    ├── user.ts                   # ユーザー型定義
    ├── dog.ts                    # 犬型定義
    ├── dailyLog.ts               # 日次ログ型定義
    ├── photo.ts                  # 写真型定義
    ├── schedule.ts               # スケジュール型定義
    └── member.ts                 # メンバー型定義
```

---

# 9. API設計方針

## 9.1 Supabase クライアントSDK によるデータ操作

LaravelのREST APIではなく、**Supabase JS クライアント**を直接使用する。

```ts
const supabase = useSupabaseClient()

// 認証
await supabase.auth.signUp({ email, password })
await supabase.auth.signInWithPassword({ email, password })
await supabase.auth.signOut()
await supabase.auth.getSession()

// 犬管理（RLSでユーザー分離）
await supabase.from('dogs').select('*')
await supabase.from('dogs').insert({ name, owner_user_id })
await supabase.from('dogs').update({ name }).eq('id', dogId)
await supabase.from('dogs').delete().eq('id', dogId)

// 日次ログ
await supabase.from('daily_logs')
  .select('*')
  .eq('dog_id', dogId)
  .order('log_date', { ascending: false })

// 写真（Supabase Storage）
await supabase.storage
  .from('dog-photos')
  .upload(`${dogId}/${logId}/${filename}`, file)

await supabase.storage
  .from('dog-photos')
  .getPublicUrl(`${dogId}/${logId}/${filename}`)

// スケジュール
await supabase.from('schedules')
  .select('*').eq('dog_id', dogId)

// メンバー
await supabase.from('members')
  .select('*, users(name, email)').eq('dog_id', dogId)
```

## 9.2 RLS ポリシー方針

```sql
-- dogs: 所有者またはメンバーのみアクセス可
CREATE POLICY "dogs_access" ON dogs
  USING (
    owner_user_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM members
      WHERE members.dog_id = dogs.id
        AND members.user_id = auth.uid()
    )
  );

-- daily_logs: 犬へのアクセス権があるユーザーのみ
CREATE POLICY "logs_access" ON daily_logs
  USING (
    EXISTS (
      SELECT 1 FROM dogs
      WHERE dogs.id = daily_logs.dog_id
        AND (dogs.owner_user_id = auth.uid()
          OR EXISTS (SELECT 1 FROM members WHERE dog_id = dogs.id AND user_id = auth.uid()))
    )
  );
```

---

# 10. 将来拡張戦略（Phase2以降）

## 10.1 追加される可能性のある機能

### 分析・可視化
- 健康データの傾向分析
- 長期推移グラフ（90日・180日・1年）
- 異常値検知・アラート
- 変化点の自動抽出

### 通知・リマインド
- 食事・通院・トリミング等の予定通知
- 記録忘れ防止通知
- 体重変化などに対するアラート

### データ出力
- CSV / PDFエクスポート
- 病院提出用データの整形出力
- 印刷用レポート生成

### 共有機能の強化
- 幼稚園、トリマー、病院など外部関係者との共有
- 施設単位のアカウント管理
- 詳細な権限制御（項目単位での制御）
- 監査ログ / 変更履歴管理

### 外部連携
- カレンダー連携（Google Calendar等）
- 通知サービス連携
- 他の健康管理サービスとのデータ連携

---

## 10.2 拡張方針

Phase1では、公開運用のための**最小限の共有・認証・永続保存**までを扱う。

Phase2では、蓄積された健康データを以下のように活用する：
- **振り返る**：長期推移・傾向分析
- **比較する**：他の犬との比較・標準値との比較
- **共有する**：外部関係者との連携強化
- **判断材料として使う**：通院判断・健康管理の意思決定支援

---

## 10.3 データ構造の移行方針

### Phase0構造（ローカルMVP）
```
dogs
├── daily_logs
└── photos (IndexedDB)
```

### Phase1構造（公開運用）
```
users
└── dogs
    ├── daily_logs
    │   └── photos (クラウド)
    ├── schedules
    └── members
```

### Phase2構造（分析・連携拡張）
```
users
└── dogs
    ├── daily_logs
    │   └── photos
    ├── schedules
    ├── members
    ├── analysis_results (新規)
    ├── notifications (新規)
    └── audit_logs (新規)
```

---

# 11. Phase0との互換性

## 11.1 データ移行方針

Phase0で作成されたIndexedDBデータは、Phase1移行時に以下の手順で移行可能とする：

1. Phase0データのエクスポート機能を提供
2. Phase1でインポート機能を提供
3. 写真データをクラウドストレージへアップロード
4. 日次ログデータをサーバーへ保存

## 11.2 UI/UX継承

Phase0で成立した以下の体験は**Phase1でも維持**する：
- 1分以内で入力完結
- ダッシュボード中心の導線
- 未入力項目の許容
- シンプルなグラフ表示

---

# 12. 設計まとめ

Phase1は、

- **Phase0で成立した継続記録体験を維持**しながら
- **公開運用に必要な認証・永続保存・共有基盤を導入**し
- **実際の日常利用に耐える構造へ拡張する**

フェーズである。

設計上は、**Dog を中心**に以下を紐づける構造を採用：
- DailyLog（日次健康ログ）
- Photo（写真）
- Schedule（スケジュール）
- Member（共有メンバー）

これにより、単独利用MVPから多端末・複数ユーザー利用へ自然に移行できる形とする。

Phase1では、機能を増やしすぎず、

**「続くこと」と「公開運用に耐えること」の両立**

を最優先とする。
