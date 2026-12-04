import type { UserProfile } from '@/features/user/types/user'

/** Một lựa chọn hiển thị dạng chip: value gửi lên API, label hiện cho người dùng. */
export interface ChipOption<TValue extends string> {
  value: TValue
  label: string
}

type Gender = NonNullable<UserProfile['gender']>
type ActivityLevel = NonNullable<UserProfile['activityLevel']>
type SpiceLevel = NonNullable<UserProfile['spiceLevel']>
type DietStyle = NonNullable<UserProfile['dietStyle']>
type WeightGoal = NonNullable<UserProfile['weightGoal']>

export const SPICE_LEVEL_OPTIONS: ChipOption<SpiceLevel>[] = [
  { value: 'none', label: 'Không cay' },
  { value: 'mild', label: 'Nhẹ' },
  { value: 'medium', label: 'Vừa' },
  { value: 'hot', label: 'Cay' },
]

export const DIET_STYLE_OPTIONS: ChipOption<DietStyle>[] = [
  { value: 'normal', label: 'Thường' },
  { value: 'vegetarian', label: 'Chay' },
  { value: 'vegan', label: 'Thuần chay' },
  { value: 'keto', label: 'Keto' },
]

export const GENDER_OPTIONS: ChipOption<Gender>[] = [
  { value: 'male', label: 'Nam' },
  { value: 'female', label: 'Nữ' },
  { value: 'other', label: 'Khác' },
]

export const ACTIVITY_LEVEL_OPTIONS: ChipOption<ActivityLevel>[] = [
  { value: 'sedentary', label: 'Ít' },
  { value: 'light', label: 'Nhẹ' },
  { value: 'moderate', label: 'Vừa' },
  { value: 'active', label: 'Nhiều' },
]

export const WEIGHT_GOAL_OPTIONS: ChipOption<WeightGoal>[] = [
  { value: 'lose_weight', label: 'Giảm cân' },
  { value: 'maintain', label: 'Giữ cân' },
  { value: 'gain_muscle', label: 'Tăng cơ' },
]

/** Hệ số nhân TDEE theo mức vận động. */
const ACTIVITY_FACTOR: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
}

/** Điều chỉnh calo theo mục tiêu cân nặng. */
const GOAL_ADJUSTMENT: Record<WeightGoal, number> = {
  lose_weight: -500,
  maintain: 0,
  gain_muscle: 300,
}

export function calculateAge(birthDate: string | null): number | null {
  if (!birthDate) return null

  const birth = new Date(birthDate)
  if (Number.isNaN(birth.getTime())) return null

  const today = new Date()
  let age = today.getFullYear() - birth.getFullYear()
  const monthDiff = today.getMonth() - birth.getMonth()
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
    age -= 1
  }

  return age >= 0 && age < 130 ? age : null
}

/**
 * Gợi ý calo mỗi ngày theo công thức Mifflin-St Jeor:
 * BMR × hệ số vận động, rồi cộng/trừ theo mục tiêu.
 * Trả về null nếu hồ sơ chưa đủ dữ liệu.
 *
 * TODO: backend nên tính con số này để frontend và AI dùng chung một nguồn.
 */
export function suggestDailyCalories(profile: UserProfile | null): number | null {
  if (!profile) return null

  const { gender, heightCm, weightKg, activityLevel, weightGoal } = profile
  const age = calculateAge(profile.birthDate)

  if (!gender || !heightCm || !weightKg || !activityLevel || age === null) {
    return null
  }

  const genderOffset = gender === 'male' ? 5 : gender === 'female' ? -161 : -78
  const bmr = 10 * weightKg + 6.25 * heightCm - 5 * age + genderOffset
  const tdee = bmr * ACTIVITY_FACTOR[activityLevel]
  const adjusted = tdee + (weightGoal ? GOAL_ADJUSTMENT[weightGoal] : 0)

  return Math.max(1200, Math.round(adjusted / 50) * 50)
}
