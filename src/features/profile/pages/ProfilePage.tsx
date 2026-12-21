import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  EditFieldSheet,
  type EditFieldConfig,
} from '@/features/profile/components/EditFieldSheet'
import {
  TagPickerSheet,
  type TagPickerConfig,
} from '@/features/profile/components/TagPickerSheet'
import {
  ALLERGY_SUGGESTIONS,
  CUISINE_SUGGESTIONS,
  DISLIKE_SUGGESTIONS,
} from '@/features/profile/constants/suggestions'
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
} from '@/features/profile/constants/profileOptions'
import { useProfileSave } from '@/features/profile/hooks/useProfileSave'
import {
  replaceMyFavoriteCuisines,
  replaceMyRestrictions,
  updateMyAccount,
  updateMyProfile,
} from '@/features/user/api/userApi'
import type {
  IngredientRestriction,
  EditableUserProfile,
  UserProfile,
} from '@/features/user/types/user'
import { useAuth } from '@/shared/auth/authContextValue'
import { SavingOverlay } from '@/shared/components/SavingOverlay'
import { AppPage } from '@/shared/components/AppPage'
import { usePageTitle } from '@/shared/hooks/usePageTitle'
import {
  ArrowLeftIcon,
  BookmarkIcon,
  BulbIcon,
  CloseIcon,
  HistoryIcon,
  LogoutIcon,
} from '@/shared/components/Icons'
import '@/shared/styles/sheet.css'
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
  age: null,
  suggestedDailyCalorie: null,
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
  const letters =
    words.length === 1 ? words[0].slice(0, 2) : words.at(-2)![0] + words.at(-1)![0]
  return letters.toUpperCase()
}

function numberInRange(min: number, max: number, unit: string) {
  return (raw: string): string | null => {
    const parsed = Number(raw)
    if (!raw || Number.isNaN(parsed)) return 'Vui lòng nhập một con số.'
    if (parsed < min || parsed > max) {
      return `Giá trị phải nằm trong khoảng ${min}–${max} ${unit}.`
    }
    return null
  }
}

export function ProfilePage() {
  usePageTitle('Hồ sơ')
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const { save, isSaving, saveError, clearSaveError } = useProfileSave()

  const [editing, setEditing] = useState<EditFieldConfig | null>(null)
  const [picking, setPicking] = useState<TagPickerConfig | null>(null)

  const [pending, setPending] = useState<Partial<EditableUserProfile>>({})

  const profile = { ...(user?.profile ?? EMPTY_PROFILE), ...pending }
  const restrictions = useMemo(() => user?.restrictions ?? [], [user])

  const allergies = useMemo(
    () => restrictions.filter((item) => item.restrictionType === 'allergic'),
    [restrictions],
  )

  const dislikes = useMemo(
    () => restrictions.filter((item) => item.restrictionType === 'disliked'),
    [restrictions],
  )

  const cuisines = useMemo(
    () => (user?.favoriteCuisines ?? []).map((item) => item.cuisineName),
    [user],
  )

  const age = profile.age
  const suggestedCalories = profile.suggestedDailyCalorie


  const saveProfile = async (payload: Partial<EditableUserProfile>) => {
    setPending((current) => ({ ...current, ...payload }))
    const ok = await save(() => updateMyProfile(payload))

    setPending((current) => {
      const next = { ...current }
      for (const key of Object.keys(payload)) delete next[key as keyof EditableUserProfile]
      return next
    })

    return ok
  }

  const saveRestrictions = (
    items: Pick<IngredientRestriction, 'ingredientName' | 'restrictionType'>[],
  ) =>
    save(() =>
      replaceMyRestrictions(
        items.map(({ ingredientName, restrictionType }) => ({
          ingredientName,
          restrictionType,
        })),
      ),
    )

  /** Thay toàn bộ các mục thuộc một loại, giữ nguyên loại còn lại. */
  const replaceRestrictionsOfType = (
    names: string[],
    restrictionType: IngredientRestriction['restrictionType'],
  ) =>
    saveRestrictions([
      ...restrictions.filter((item) => item.restrictionType !== restrictionType),
      ...names.map((ingredientName) => ({ ingredientName, restrictionType })),
    ])

  const removeRestriction = (
    name: string,
    restrictionType: IngredientRestriction['restrictionType'],
  ) =>
    saveRestrictions(
      restrictions.filter(
        (item) =>
          !(item.ingredientName === name && item.restrictionType === restrictionType),
      ),
    )

  const saveCuisines = (names: string[]) =>
    save(() => replaceMyFavoriteCuisines(names))

  const submitEdit = async (raw: string) => {
    if (!editing) return

    let ok = false

    switch (editing.key) {
      case 'fullName':
        ok = await save(() => updateMyAccount({ fullName: raw }))
        break
      case 'birthDate':
        ok = await saveProfile({ birthDate: raw })
        break
      case 'heightCm':
        ok = await saveProfile({ heightCm: Number(raw) })
        break
      case 'weightKg':
        ok = await saveProfile({ weightKg: Number(raw) })
        break
      case 'dailyCalorieGoal':
        ok = await saveProfile({ dailyCalorieGoal: Number(raw) })
        break
      case 'budgetPerMeal':
        ok = await saveProfile({ budgetPerMeal: Number(raw) })
        break
    }

    if (ok) setEditing(null)
  }

  /** Lưu cả danh sách vừa chọn trong picker bằng một request. */
  const submitPicker = async (names: string[]) => {
    if (!picking) return

    const ok =
      picking.key === 'cuisine'
        ? await saveCuisines(names)
        : await replaceRestrictionsOfType(
            names,
            picking.key as IngredientRestriction['restrictionType'],
          )

    if (ok) setPicking(null)
  }

  const requireText = (raw: string) => (raw ? null : 'Vui lòng nhập nội dung.')

  if (!user) return null

  return (
    <AppPage navigation={false}>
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

        {saveError ? (
          <div className="form-alert profile-alert" role="alert">
            <span>{saveError}</span>
            <button
              type="button"
              className="profile-alert-close"
              aria-label="Đóng thông báo"
              onClick={clearSaveError}
            >
              <CloseIcon className="icon" width={15} height={15} />
            </button>
          </div>
        ) : null}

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
          <button
            type="button"
            className="ghost-button"
            onClick={() =>
              setEditing({
                key: 'fullName',
                title: 'Họ và tên',
                inputType: 'text',
                initialValue: user.fullName ?? '',
                placeholder: 'Nguyễn Văn A',
                validate: requireText,
              })
            }
          >
            Sửa
          </button>
        </div>

        <ProfileSection title="Khẩu vị & chế độ ăn">
          <ChipSelect
            label="Độ cay"
            options={SPICE_LEVEL_OPTIONS}
            value={profile.spiceLevel}
            onChange={(value) => void saveProfile({ spiceLevel: value })}
          />
          <ChipSelect
            label="Chế độ ăn"
            options={DIET_STYLE_OPTIONS}
            value={profile.dietStyle}
            onChange={(value) => void saveProfile({ dietStyle: value })}
          />
          <ChipTagList
            label="Dị ứng"
            hint="AI sẽ loại bỏ hoàn toàn"
            tone="danger"
            items={allergies.map((item) => item.ingredientName)}
            onRemove={(name) => void removeRestriction(name, 'allergic')}
            onAdd={() =>
              setPicking({
                key: 'allergic',
                title: 'Nguyên liệu bị dị ứng',
                label: 'Tìm hoặc nhập tên nguyên liệu',
                placeholder: 'Hải sản, đậu phộng…',
                tone: 'danger',
                suggestions: ALLERGY_SUGGESTIONS,
                current: allergies.map((item) => item.ingredientName),
              })
            }
          />
          <ChipTagList
            label="Không thích"
            hint="AI sẽ hạn chế dùng"
            tone="neutral"
            items={dislikes.map((item) => item.ingredientName)}
            onRemove={(name) => void removeRestriction(name, 'disliked')}
            onAdd={() =>
              setPicking({
                key: 'disliked',
                title: 'Nguyên liệu không thích',
                label: 'Tìm hoặc nhập tên nguyên liệu',
                placeholder: 'Hành tây, mướp đắng…',
                tone: 'neutral',
                suggestions: DISLIKE_SUGGESTIONS,
                current: dislikes.map((item) => item.ingredientName),
              })
            }
          />
          <ChipTagList
            label="Ẩm thực yêu thích"
            tone="primary"
            items={cuisines}
            onRemove={(name) =>
              void saveCuisines(cuisines.filter((item) => item !== name))
            }
            onAdd={() =>
              setPicking({
                key: 'cuisine',
                title: 'Ẩm thực yêu thích',
                label: 'Tìm hoặc nhập tên ẩm thực',
                placeholder: 'Việt Nam, Hàn Quốc…',
                tone: 'primary',
                suggestions: CUISINE_SUGGESTIONS,
                current: cuisines,
              })
            }
          />
        </ProfileSection>

        <ProfileSection title="Thông tin cơ thể">
          <ChipSelect
            label="Giới tính"
            options={GENDER_OPTIONS}
            value={profile.gender}
            onChange={(value) => void saveProfile({ gender: value })}
          />
          <div className="profile-rows">
            <ValueRow
              label="Ngày sinh"
              value={formatDate(profile.birthDate)}
              note={age === null ? undefined : `${age} tuổi`}
              onClick={() =>
                setEditing({
                  key: 'birthDate',
                  title: 'Ngày sinh',
                  inputType: 'date',
                  initialValue: profile.birthDate?.slice(0, 10) ?? '',
                  validate: (raw) => (raw ? null : 'Vui lòng chọn ngày sinh.'),
                })
              }
            />
            <ValueRow
              label="Chiều cao"
              value={formatNumber(profile.heightCm, 'cm')}
              onClick={() =>
                setEditing({
                  key: 'heightCm',
                  title: 'Chiều cao',
                  inputType: 'number',
                  initialValue: profile.heightCm?.toString() ?? '',
                  unit: 'cm',
                  validate: numberInRange(1, 300, 'cm'),
                })
              }
            />
            <ValueRow
              label="Cân nặng"
              value={formatNumber(profile.weightKg, 'kg')}
              onClick={() =>
                setEditing({
                  key: 'weightKg',
                  title: 'Cân nặng',
                  inputType: 'number',
                  initialValue: profile.weightKg?.toString() ?? '',
                  unit: 'kg',
                  validate: numberInRange(1, 500, 'kg'),
                })
              }
            />
          </div>
          <ChipSelect
            label="Mức vận động"
            options={ACTIVITY_LEVEL_OPTIONS}
            value={profile.activityLevel}
            onChange={(value) => void saveProfile({ activityLevel: value })}
          />
        </ProfileSection>

        <ProfileSection title="Mục tiêu & chỉ số">
          <ChipSelect
            label="Mục tiêu cân nặng"
            options={WEIGHT_GOAL_OPTIONS}
            value={profile.weightGoal}
            onChange={(value) => void saveProfile({ weightGoal: value })}
          />
          <div className="profile-rows">
            <ValueRow
              label="Calo mỗi ngày"
              value={formatNumber(profile.dailyCalorieGoal, 'kcal')}
              onClick={() =>
                setEditing({
                  key: 'dailyCalorieGoal',
                  title: 'Calo mỗi ngày',
                  inputType: 'number',
                  initialValue: profile.dailyCalorieGoal?.toString() ?? '',
                  unit: 'kcal',
                  validate: numberInRange(500, 10000, 'kcal'),
                })
              }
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
                  disabled={isSaving}
                  onClick={() =>
                    void saveProfile({ dailyCalorieGoal: suggestedCalories })
                  }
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
              value={
                profile.budgetPerMeal === null
                  ? 'Chưa đặt'
                  : `${profile.budgetPerMeal.toLocaleString('vi-VN')}đ`
              }
              onClick={() =>
                setEditing({
                  key: 'budgetPerMeal',
                  title: 'Ngân sách mỗi bữa',
                  inputType: 'number',
                  initialValue: profile.budgetPerMeal?.toString() ?? '',
                  unit: 'đ',
                  validate: numberInRange(0, 100_000_000, 'đ'),
                })
              }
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

      {editing ? (
        <EditFieldSheet
          config={editing}
          isSaving={isSaving}
          onSubmit={(raw) => void submitEdit(raw)}
          onClose={() => {
            clearSaveError()
            setEditing(null)
          }}
        />
      ) : null}

      {picking ? (
        <TagPickerSheet
          config={picking}
          isSaving={isSaving}
          onSubmit={(names) => void submitPicker(names)}
          onClose={() => {
            clearSaveError()
            setPicking(null)
          }}
        />
      ) : null}

      {isSaving ? <SavingOverlay /> : null}
    </AppPage>
  )
}
