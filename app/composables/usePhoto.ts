import { db, type Photo } from './useDb'

const ALLOWED_TYPES = ['image/jpeg', 'image/png']
const MAX_SIZE_BYTES = 3 * 1024 * 1024 // 3MB
const MAX_DIM = 1200 // 最大幅/高さ (px)

export const usePhoto = () => {
  /** ファイル形式・サイズチェック */
  const validateFile = (file: File): { ok: true } | { ok: false; message: string } => {
    if (!ALLOWED_TYPES.includes(file.type)) {
      return { ok: false, message: 'JPG・PNG形式の画像を選択してください' }
    }
    if (file.size > MAX_SIZE_BYTES) {
      const mb = (file.size / 1024 / 1024).toFixed(1)
      return { ok: false, message: `ファイルサイズは3MB以内にしてください（現在: ${mb}MB）` }
    }
    return { ok: true }
  }

  /** Canvas を使って画像を圧縮し JPEG Blob を返す */
  const compressImage = (file: File): Promise<Blob> =>
    new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file)
      const img = new Image()
      img.onload = () => {
        URL.revokeObjectURL(url)
        let w = img.naturalWidth
        let h = img.naturalHeight
        if (w > MAX_DIM || h > MAX_DIM) {
          if (w >= h) { h = Math.round((h * MAX_DIM) / w); w = MAX_DIM }
          else { w = Math.round((w * MAX_DIM) / h); h = MAX_DIM }
        }
        const canvas = document.createElement('canvas')
        canvas.width = w
        canvas.height = h
        const ctx = canvas.getContext('2d')!
        ctx.drawImage(img, 0, 0, w, h)
        canvas.toBlob(
          blob => (blob ? resolve(blob) : reject(new Error('画像の圧縮に失敗しました'))),
          'image/jpeg',
          0.82
        )
      }
      img.onerror = () => {
        URL.revokeObjectURL(url)
        reject(new Error('画像の読み込みに失敗しました'))
      }
      img.src = url
    })

  /** 写真を IndexedDB に保存し、photoId を返す */
  const savePhoto = async (
    dogId: string,
    logDate: string,
    file: File
  ): Promise<string> => {
    const v = validateFile(file)
    if (!v.ok) throw new Error(v.message)

    const blob = await compressImage(file)

    // 既存写真を置き換える
    await deletePhotoByLog(dogId, logDate)

    const id = crypto.randomUUID()
    const photo: Photo = {
      id,
      dogId,
      logDate,
      blob,
      mimeType: 'image/jpeg',
      size: blob.size,
      createdAt: new Date().toISOString()
    }
    await db.photos.add(photo)
    return id
  }

  /** dogId + logDate に紐づく写真を削除 */
  const deletePhotoByLog = async (dogId: string, logDate: string) => {
    const existing = await db.photos
      .where('[dogId+logDate]')
      .equals([dogId, logDate])
      .first()
    if (existing) await db.photos.delete(existing.id)
  }

  /** photoId から ObjectURL を生成（使用後に URL.revokeObjectURL が必要） */
  const getPhotoUrl = async (photoId: string): Promise<string | null> => {
    const photo = await db.photos.get(photoId)
    if (!photo) return null
    return URL.createObjectURL(photo.blob)
  }

  /** dogId + logDate から Photo レコードを取得 */
  const getPhotoByLog = async (dogId: string, logDate: string): Promise<Photo | null> =>
    (await db.photos
      .where('[dogId+logDate]')
      .equals([dogId, logDate])
      .first()) ?? null

  return { validateFile, compressImage, savePhoto, deletePhotoByLog, getPhotoUrl, getPhotoByLog }
}
