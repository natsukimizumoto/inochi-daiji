-- =============================================
-- いのちだいじ Phase1 スキーマ
-- Supabase SQL Editor で実行してください
-- =============================================

-- UUID拡張（Supabaseはデフォルト有効）
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =============================================
-- テーブル定義
-- =============================================

-- 愛犬プロフィール
CREATE TABLE IF NOT EXISTS dogs (
  id             UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  owner_user_id  UUID        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name           TEXT        NOT NULL,
  birthday       DATE,
  breed          TEXT,
  memo           TEXT,
  target_min     NUMERIC(5,2) CHECK (target_min > 0 AND target_min <= 30),
  target_max     NUMERIC(5,2) CHECK (target_max > 0 AND target_max <= 30),
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT target_range CHECK (target_min IS NULL OR target_max IS NULL OR target_min < target_max)
);

-- 日次健康ログ
CREATE TABLE IF NOT EXISTS daily_logs (
  id             UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  dog_id         UUID        NOT NULL REFERENCES dogs(id) ON DELETE CASCADE,
  log_date       DATE        NOT NULL,
  weight         NUMERIC(5,2) CHECK (weight >= 0.1 AND weight <= 30),
  memo           TEXT,
  food           TEXT,
  feeding_count  INTEGER     CHECK (feeding_count >= 0),
  poop_status    TEXT        CHECK (poop_status IN ('normal','soft','very_soft','diarrhea','constipation')),
  poop_count     INTEGER     CHECK (poop_count >= 0),
  created_by     UUID        NOT NULL REFERENCES auth.users(id),
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(dog_id, log_date)
);

-- 写真（日次ログに複数枚添付）
CREATE TABLE IF NOT EXISTS photos (
  id             UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  daily_log_id   UUID        NOT NULL REFERENCES daily_logs(id) ON DELETE CASCADE,
  image_url      TEXT        NOT NULL,
  storage_key    TEXT        NOT NULL,
  mime_type      TEXT        NOT NULL,
  size           INTEGER     NOT NULL CHECK (size > 0),
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- スケジュール（通院・トリミング等）
CREATE TABLE IF NOT EXISTS schedules (
  id         UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  dog_id     UUID        NOT NULL REFERENCES dogs(id) ON DELETE CASCADE,
  date       DATE        NOT NULL,
  type       TEXT        NOT NULL CHECK (type IN ('vet','grooming','vaccine','other')),
  memo       TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 共有メンバー
CREATE TABLE IF NOT EXISTS members (
  id         UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  dog_id     UUID        NOT NULL REFERENCES dogs(id) ON DELETE CASCADE,
  user_id    UUID        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role       TEXT        NOT NULL CHECK (role IN ('editor','viewer')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(dog_id, user_id)
);

-- =============================================
-- updated_at 自動更新トリガー
-- =============================================

CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER dogs_updated_at        BEFORE UPDATE ON dogs        FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER daily_logs_updated_at  BEFORE UPDATE ON daily_logs  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER schedules_updated_at   BEFORE UPDATE ON schedules   FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER members_updated_at     BEFORE UPDATE ON members     FOR EACH ROW EXECUTE FUNCTION update_updated_at();
