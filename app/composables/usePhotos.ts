import type { Photo } from '~/types'

const BUCKET = 'dog-photos'
const MAX_DIM = 1200

/** Canvas 圧縮（Phase0 から継承） */
const compressImage = (file: File): Promise<Blob> =>
  new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      URL.revokeObjectURL(url)
      let w = img.naturalWidth, h = img.naturalHeight
      if (w > MAX_DIM || h > MAX_DIM) {
        if (w >= h) { h = Math.round((h * MAX_DIM) / w); w = MAX_DIM }
        else { w = Math.round((w * MAX_DIM) / h); h = MAX_DIM }
      }
      const canvas = document.createElement('canvas')
      canvas.width = w; canvas.height = h
      canvas.getContext('2d')!.drawImage(img, 0, 0, w, h)
      canvas.toBlob(
        b => (b ? resolve(b) : reject(new Error('圧縮に失敗しました'))),
        'image/jpeg', 0.82
      )
    }
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('読み込みに失敗しました')) }
    img.src = url
  })

export const usePhotos = () => {
  const supabase = useSupabase()

  /** 写真をアップロードして photos テーブルに保存 */
  const uploadPhoto = async (
    dogId: string,
    logId: string,
    file: File
  ): Promise<Photo> => {
    if (!['image/jpeg', 'image/png'].includes(file.type)) {
      throw new Error('JPG・PNG 形式の画像を選択してください')
    }
    if (file.size > 3 * 1024 * 1024) {
      throw new Error(`ファイルサイズは3MB以内にしてください（現在: ${(file.size / 1024 / 1024).toFixed(1)}MB）`)
    }

    const blob = await compressImage(file)
    const ext = 'jpg'
    const storageKey = `${dogId}/${logId}/${crypto.randomUUID()}.${ext}`

    const { error: uploadError } = await supabase.storage
      .from(BUCKET)
      .upload(storageKey, blob, { contentType: 'image/jpeg', upsert: false })
    if (uploadError) throw uploadError

    const { data: { publicUrl } } = supabase.storage
      .from(BUCKET)
      .getPublicUrl(storageKey)

    const { data, error } = await supabase
      .from('photos')
      .insert({
        daily_log_id: logId,
        image_url: publicUrl,
        storage_key: storageKey,
        mime_type: 'image/jpeg',
        size: blob.size
      })
      .select()
      .single()
    if (error) throw error
    return data
  }

  /** 写真を削除（Storage + DB） */
  const deletePhoto = async (photo: Pick<Photo, 'id' | 'storage_key'>): Promise<void> => {
    const { error: storageError } = await supabase.storage
      .from(BUCKET)
      .remove([photo.storage_key])
    if (storageError) console.warn('Storage削除エラー:', storageError)

    const { error } = await supabase.from('photos').delete().eq('id', photo.id)
    if (error) throw error
  }

  /** ログIDから写真一覧を取得 */
  const fetchPhotos = async (logId: string): Promise<Photo[]> => {
    const { data, error } = await supabase
      .from('photos')
      .select('*')
      .eq('daily_log_id', logId)
      .order('created_at')
    if (error) throw error
    return data ?? []
  }

  return { uploadPhoto, deletePhoto, fetchPhotos }
}
