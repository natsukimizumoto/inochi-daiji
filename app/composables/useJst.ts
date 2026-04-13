/** Phase0固定: Asia/Tokyo (UTC+9) */
const JST_OFFSET = 9 * 60 * 60 * 1000

export const useJst = () => {
  /** 今日の日付を YYYY-MM-DD (JST) で返す */
  const todayJst = (): string => {
    const jst = new Date(Date.now() + JST_OFFSET)
    return jst.toISOString().slice(0, 10)
  }

  /** YYYY-MM-DD → "M/D" 表示 */
  const formatShort = (dateStr: string): string => {
    const [, m, d] = dateStr.split('-')
    return `${Number(m)}/${Number(d)}`
  }

  /** YYYY-MM-DD → "YYYY年M月D日" 表示 */
  const formatJp = (dateStr: string): string => {
    const [y, m, d] = dateStr.split('-')
    return `${y}年${Number(m)}月${Number(d)}日`
  }

  /**
   * 今日を末日として直近 n 日分の日付配列を返す（昇順）
   * 例: n=7 → ["2025-04-07", ..., "2025-04-13"]
   */
  const lastNDays = (n: number): string[] => {
    const today = todayJst()
    const [y, mo, d] = today.split('-').map(Number)
    const result: string[] = []
    for (let i = n - 1; i >= 0; i--) {
      const dt = new Date(Date.UTC(y, mo - 1, d - i))
      result.push(dt.toISOString().slice(0, 10))
    }
    return result
  }

  /** dateStr から n 日前の YYYY-MM-DD を返す */
  const subtractDays = (dateStr: string, n: number): string => {
    const [y, mo, d] = dateStr.split('-').map(Number)
    const dt = new Date(Date.UTC(y, mo - 1, d - n))
    return dt.toISOString().slice(0, 10)
  }

  return { todayJst, formatShort, formatJp, lastNDays, subtractDays }
}
