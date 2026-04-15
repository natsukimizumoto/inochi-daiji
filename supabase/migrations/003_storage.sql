-- =============================================
-- Supabase Storage 設定
-- 002_rls.sql 実行後に実行してください
-- =============================================

-- dog-photos バケット作成（公開バケット）
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'dog-photos',
  'dog-photos',
  true,
  10485760,  -- 10MB（アップロード前に圧縮するため余裕を持たせる）
  ARRAY['image/jpeg', 'image/png']
)
ON CONFLICT (id) DO NOTHING;

-- Storage RLS
CREATE POLICY "photos_upload" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'dog-photos'
    AND auth.uid() IS NOT NULL
  );

CREATE POLICY "photos_public_read" ON storage.objects
  FOR SELECT USING (bucket_id = 'dog-photos');

CREATE POLICY "photos_owner_delete" ON storage.objects
  FOR DELETE USING (
    bucket_id = 'dog-photos'
    AND auth.uid() IS NOT NULL
  );
