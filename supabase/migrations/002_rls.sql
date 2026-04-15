-- =============================================
-- Row Level Security (RLS) ポリシー
-- 001_schema.sql 実行後に実行してください
-- =============================================

-- RLS 有効化
ALTER TABLE dogs       ENABLE ROW LEVEL SECURITY;
ALTER TABLE daily_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE photos     ENABLE ROW LEVEL SECURITY;
ALTER TABLE schedules  ENABLE ROW LEVEL SECURITY;
ALTER TABLE members    ENABLE ROW LEVEL SECURITY;

-- =============================================
-- ヘルパー関数: ユーザーが犬へのアクセス権を持つか
-- =============================================

CREATE OR REPLACE FUNCTION has_dog_access(dog_uuid UUID)
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM dogs
    WHERE id = dog_uuid
      AND (
        owner_user_id = auth.uid()
        OR EXISTS (
          SELECT 1 FROM members
          WHERE dog_id = dog_uuid AND user_id = auth.uid()
        )
      )
  );
$$ LANGUAGE SQL SECURITY DEFINER STABLE;

-- ユーザーが犬に対して editor 権限を持つか（または所有者か）
CREATE OR REPLACE FUNCTION has_dog_edit_access(dog_uuid UUID)
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM dogs WHERE id = dog_uuid AND owner_user_id = auth.uid()
  ) OR EXISTS (
    SELECT 1 FROM members
    WHERE dog_id = dog_uuid AND user_id = auth.uid() AND role = 'editor'
  );
$$ LANGUAGE SQL SECURITY DEFINER STABLE;

-- =============================================
-- dogs ポリシー
-- =============================================

CREATE POLICY "dogs_select" ON dogs
  FOR SELECT USING (has_dog_access(id));

CREATE POLICY "dogs_insert" ON dogs
  FOR INSERT WITH CHECK (owner_user_id = auth.uid());

CREATE POLICY "dogs_update" ON dogs
  FOR UPDATE USING (owner_user_id = auth.uid());

CREATE POLICY "dogs_delete" ON dogs
  FOR DELETE USING (owner_user_id = auth.uid());

-- =============================================
-- daily_logs ポリシー
-- =============================================

CREATE POLICY "logs_select" ON daily_logs
  FOR SELECT USING (has_dog_access(dog_id));

CREATE POLICY "logs_insert" ON daily_logs
  FOR INSERT WITH CHECK (
    has_dog_edit_access(dog_id)
    AND created_by = auth.uid()
  );

CREATE POLICY "logs_update" ON daily_logs
  FOR UPDATE USING (has_dog_edit_access(dog_id));

CREATE POLICY "logs_delete" ON daily_logs
  FOR DELETE USING (
    -- 所有者は全削除可
    EXISTS (SELECT 1 FROM dogs WHERE id = daily_logs.dog_id AND owner_user_id = auth.uid())
    -- editor は自分が作成したログを削除可
    OR (created_by = auth.uid() AND has_dog_edit_access(dog_id))
  );

-- =============================================
-- photos ポリシー
-- =============================================

CREATE POLICY "photos_select" ON photos
  FOR SELECT USING (
    has_dog_access((SELECT dog_id FROM daily_logs WHERE id = photos.daily_log_id))
  );

CREATE POLICY "photos_insert" ON photos
  FOR INSERT WITH CHECK (
    has_dog_edit_access((SELECT dog_id FROM daily_logs WHERE id = photos.daily_log_id))
  );

CREATE POLICY "photos_delete" ON photos
  FOR DELETE USING (
    has_dog_edit_access((SELECT dog_id FROM daily_logs WHERE id = photos.daily_log_id))
  );

-- =============================================
-- schedules ポリシー
-- =============================================

CREATE POLICY "schedules_select" ON schedules
  FOR SELECT USING (has_dog_access(dog_id));

CREATE POLICY "schedules_insert" ON schedules
  FOR INSERT WITH CHECK (has_dog_edit_access(dog_id));

CREATE POLICY "schedules_update" ON schedules
  FOR UPDATE USING (has_dog_edit_access(dog_id));

CREATE POLICY "schedules_delete" ON schedules
  FOR DELETE USING (has_dog_edit_access(dog_id));

-- =============================================
-- members ポリシー（所有者のみ管理）
-- =============================================

CREATE POLICY "members_select" ON members
  FOR SELECT USING (has_dog_access(dog_id));

CREATE POLICY "members_insert" ON members
  FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM dogs WHERE id = dog_id AND owner_user_id = auth.uid())
  );

CREATE POLICY "members_update" ON members
  FOR UPDATE USING (
    EXISTS (SELECT 1 FROM dogs WHERE id = dog_id AND owner_user_id = auth.uid())
  );

CREATE POLICY "members_delete" ON members
  FOR DELETE USING (
    EXISTS (SELECT 1 FROM dogs WHERE id = dog_id AND owner_user_id = auth.uid())
  );
