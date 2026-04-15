// =============================================
// いのちだいじ Phase1 型定義
// DB の snake_case カラム名をそのまま使用
// =============================================

export interface Dog {
  id: string
  owner_user_id: string
  name: string
  birthday?: string        // YYYY-MM-DD
  breed?: string
  memo?: string
  target_min?: number
  target_max?: number
  created_at: string
  updated_at: string
}

export type DogInput = Pick<Dog, 'name'> & Partial<Pick<Dog, 'birthday' | 'breed' | 'memo' | 'target_min' | 'target_max'>>

// =============================================

export type PoopStatus = 'normal' | 'soft' | 'very_soft' | 'diarrhea' | 'constipation'

export const POOP_STATUS_LABELS: Record<PoopStatus, string> = {
  normal:       '正常',
  soft:         'やや軟便',
  very_soft:    '軟便',
  diarrhea:     '下痢',
  constipation: '便秘'
}

export interface DailyLog {
  id: string
  dog_id: string
  log_date: string         // YYYY-MM-DD
  weight?: number
  memo?: string
  food?: string
  feeding_count?: number
  poop_status?: PoopStatus
  poop_count?: number
  created_by: string
  created_at: string
  updated_at: string
  // JOIN で取得する場合
  photos?: Photo[]
  creator?: { name?: string; email?: string }
}

export type DailyLogInput = Partial<Pick<DailyLog,
  'weight' | 'memo' | 'food' | 'feeding_count' | 'poop_status' | 'poop_count'
>>

// =============================================

export interface Photo {
  id: string
  daily_log_id: string
  image_url: string
  storage_key: string
  mime_type: string
  size: number
  created_at: string
}

// =============================================

export type ScheduleType = 'vet' | 'grooming' | 'vaccine' | 'other'

export const SCHEDULE_TYPE_LABELS: Record<ScheduleType, string> = {
  vet:      '通院',
  grooming: 'トリミング',
  vaccine:  'ワクチン',
  other:    'その他'
}

export const SCHEDULE_TYPE_ICONS: Record<ScheduleType, string> = {
  vet:      'local_hospital',
  grooming: 'content_cut',
  vaccine:  'vaccines',
  other:    'event'
}

export interface Schedule {
  id: string
  dog_id: string
  date: string             // YYYY-MM-DD
  type: ScheduleType
  memo?: string
  created_at: string
  updated_at: string
}

export type ScheduleInput = Pick<Schedule, 'date' | 'type'> & Pick<Partial<Schedule>, 'memo'>

// =============================================

export type MemberRole = 'editor' | 'viewer'

export const MEMBER_ROLE_LABELS: Record<MemberRole, string> = {
  editor: '編集可能',
  viewer: '閲覧のみ'
}

export interface Member {
  id: string
  dog_id: string
  user_id: string
  role: MemberRole
  created_at: string
  updated_at: string
  // JOIN
  user?: { name?: string; email?: string }
}
