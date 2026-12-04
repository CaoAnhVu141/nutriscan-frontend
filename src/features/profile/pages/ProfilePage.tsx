import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ChipSelect,
  ChipTagList,
  LinkRow,
  ProfileSection,
  ValueRow,
} from '@/features/profile/components/ProfileControls'
import {
  ACTIVITY_LEVEL_OPTIONS,
  DIET_STYLE_OPTIONS,
  GENDER_OPTIONS,
  SPICE_LEVEL_OPTIONS,
  WEIGHT_GOAL_OPTIONS,
  calculateAge,
  suggestDailyCalories,
} from '@/features/profile/constants/profileOptions'
import type { UserProfile } from '@/features/user/types/user'
import { useAuth } from '@/shared/auth/AuthContext'
import {
  ArrowLeftIcon,
  BookmarkIcon,
  BulbIcon,
  HistoryIcon,
  LogoutIcon,
} from '@/shared/components/Icons'
import './ProfilePage.css'

const EMPTY_PROFILE: UserProfile = {
  gender: null,
  birthDate: null,
  heightCm: null,
  weightKg: null,
  activityLevel: null,
  spiceLevel: null,
  dietStyle: null,
  weightGoal: null,
  dailyCalorieGoal: null,
  budgetPerMeal: null,
}

function formatDate(value: string | null): string {
  if (!value) return 'Chưa đặt'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Chưa đặt'
  return date.toLocaleDateString('vi-VN')
}

function formatNumber(value: number | null, unit: string): string {
  if (value === null) return 'Chưa đặt'
  return `${value.toLocaleString('vi-VN')} ${unit}`
}

function initialsOf(fullName: string | null, email: string): string {
  const source = fullName?.trim()
  if (!source) return email.slice(0, 2).toUpperCase()

  const words = source.split(/\s+/)
  const letters = words.length === 1 ? words[0].slice(0, 2) : words.at(-2)![0] + words.at(-1)![0]
  return letters.toUpperCase()
}

export function ProfilePage() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  // Chỉnh sửa tạm ở client; bước sau sẽ nối vào PATCH /users/me/profile.
  const [draft, setDraft] = useState<UserProfile>(user?.profile ?? EMPTY_PROFILE)

  const allergies = useMemo(
    () =>
      (user?.restrictions ?? [])
        .filter((item) => item.restrictionType === 'allergic')
        .map((item) => item.ingredientName),
    [user],
  )

  const dislikes = useMemo(
    () =>
      (user?.restrictions ?? [])
        .filter((item) => item.restrictionType === 'disliked')
        .map((item) => item.ingredientName),
    [user],
  )

  const cuisines = useMemo(
    () => (user?.favoriteCuisines ?? []).map((item) => item.cuisineName),
    [user],
  )

  const age = calculateAge(draft.birthDate)
  const suggestedCalories = suggestDailyCalories(draft)

  const patch = <TKey extends keyof UserProfile>(key: TKey, value: UserProfile[TKey]) => {
    setDraft((current) => ({ ...current, [key]: value }))
  }

  if (!user) return null

  return (
    <main className="app-shell">
      <section className="profile-page" aria-labelledby="profile-title">
        <header className="profile-header">
          <button
            type="button"
            className="back-button"
            aria-label="Quay lại"
            onClick={() => navigate(-1)}
          >
            <ArrowLeftIcon className="icon" width={20} height={20} />
          </button>
          <h1 id="profile-title" className="profile-title">
            Hồ sơ cá nhân
          </h1>
        </header>

        <div className="profile-card profile-account">
          <span className="profile-avatar" aria-hidden="true">
            {initialsOf(user.fullName, user.email)}
          </span>
          <span className="profile-account-info">
            <span className="profile-account-name">
              {user.fullName ?? 'Chưa đặt tên'}
            </span>
            <span className="profile-account-email">{user.email}</span>
          </span>
          <button type="button" className="ghost-button">
            Sửa
          </button>
        </div>

        <ProfileSection title="Khẩu vị & chế độ ăn">
          <ChipSelect
            label="Độ cay"
            options={SPICE_LEVEL_OPTIONS}
            value={draft.spiceLevel}
            onChange={(value) => patch('spiceLevel', value)}
          />
          <ChipSelect
            label="Chế độ ăn"
            options={DIET_STYLE_OPTIONS}
            value={draft.dietStyle}
            onChange={(value) => patch('dietStyle', value)}
          />
          <ChipTagList
            label="Dị ứng"
            hint="AI sẽ loại bỏ hoàn toàn"
            tone="danger"
            items={allergies}
            onRemove={() => {}}
            onAdd={() => {}}
          />
          <ChipTagList
            label="Không thích"
            hint="AI sẽ hạn chế dùng"
            tone="neutral"
            items={dislikes}
            onRemove={() => {}}
            onAdd={() => {}}
          />
          <ChipTagList
            label="Ẩm thực yêu thích"
            tone="primary"
            items={cuisines}
            onRemove={() => {}}
            onAdd={() => {}}
          />
        </ProfileSection>

        <ProfileSection title="Thông tin cơ thể">
          <ChipSelect
            label="Giới tính"
            options={GENDER_OPTIONS}
            value={draft.gender}
            onChange={(value) => patch('gender', value)}
          />
          <div className="profile-rows">
            <ValueRow
              label="Ngày sinh"
              value={formatDate(draft.birthDate)}
              note={age === null ? undefined : `${age} tuổi`}
            />
            <ValueRow label="Chiều cao" value={formatNumber(draft.heightCm, 'cm')} />
            <ValueRow label="Cân nặng" value={formatNumber(draft.weightKg, 'kg')} />
          </div>
          <ChipSelect
            label="Mức vận động"
            options={ACTIVITY_LEVEL_OPTIONS}
            value={draft.activityLevel}
            onChange={(value) => patch('activityLevel', value)}
          />
        </ProfileSection>

        <ProfileSection title="Mục tiêu & chỉ số">
          <ChipSelect
            label="Mục tiêu cân nặng"
            options={WEIGHT_GOAL_OPTIONS}
            value={draft.weightGoal}
            onChange={(value) => patch('weightGoal', value)}
          />
          <div className="profile-rows">
            <ValueRow
              label="Calo mỗi ngày"
              value={formatNumber(draft.dailyCalorieGoal, 'kcal')}
            />
          </div>

          {suggestedCalories === null ? null : (
            <>
              <div className="calorie-hint">
                <BulbIcon className="icon" width={16} height={16} />
                <span className="calorie-hint-text">
                  Gợi ý từ cơ thể bạn: {suggestedCalories.toLocaleString('vi-VN')} kcal
                </span>
                <button
                  type="button"
                  className="calorie-hint-apply"
                  onClick={() => patch('dailyCalorieGoal', suggestedCalories)}
                >
                  Dùng
                </button>
              </div>
              <p className="profile-note">
                Tính từ BMR theo giới tính, tuổi, cân nặng, chiều cao × hệ số vận
                động, điều chỉnh theo mục tiêu.
              </p>
            </>
          )}

          <div className="profile-rows">
            <ValueRow
              label="Ngân sách mỗi bữa"
              value={draft.budgetPerMeal === null ? 'Chưa đặt' : `${draft.budgetPerMeal.toLocaleString('vi-VN')}đ`}
            />
          </div>
        </ProfileSection>

        <div className="profile-card profile-links">
          <LinkRow
            icon={<BookmarkIcon className="icon" width={19} height={19} />}
            label="Công thức đã lưu"
            count={0}
          />
          <LinkRow
            icon={<HistoryIcon className="icon" width={19} height={19} />}
            label="Lịch sử nấu ăn"
            count={0}
          />
          <LinkRow
            icon={<LogoutIcon className="icon" width={19} height={19} />}
            label="Đăng xuất"
            tone="danger"
            onClick={logout}
          />
        </div>
      </section>
    </main>
  )
}
