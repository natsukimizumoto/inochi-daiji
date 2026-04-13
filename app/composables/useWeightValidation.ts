type WeightResult =
  | { ok: true; value?: number }
  | { ok: false; message: string }

export const useWeightValidation = () => {
  const validateWeight = (raw: string | number): WeightResult => {
    const s = String(raw).trim()
    if (s === '') return { ok: true, value: undefined }

    const num = Number(s)
    if (Number.isNaN(num)) return { ok: false, message: '体重は数値で入力してください' }
    if (num <= 0) return { ok: false, message: '体重は0より大きい値にしてください' }
    if (num < 0.1 || num > 30.0) {
      return { ok: false, message: '体重は0.1〜30.0kgの範囲で入力してください' }
    }

    // 0.01kg（10g）単位に丸める
    return { ok: true, value: Math.round(num * 100) / 100 }
  }

  return { validateWeight }
}
