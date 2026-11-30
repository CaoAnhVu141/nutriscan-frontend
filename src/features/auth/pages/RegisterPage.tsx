import {
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from 'react'
import { registerAccount } from '@/features/auth/api/authApi'
import { ApiError } from '@/shared/api/httpClient'
import {
  ArrowLeftIcon,
  BrandIcon,
  CheckCircleIcon,
  EyeIcon,
  EyeOffIcon,
  GoogleIcon,
  LockIcon,
  MailIcon,
  UserIcon,
} from '@/shared/components/Icons'

interface FormValues {
  fullName: string
  email: string
  password: string
}

type FieldName = keyof FormValues
type FormErrors = Partial<Record<FieldName | 'terms', string>>
type StrengthLevel = 'weak' | 'medium' | 'strong'

const initialValues: FormValues = {
  fullName: '',
  email: '',
  password: '',
}

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function validateField(name: FieldName, value: string): string | undefined {
  const trimmedValue = value.trim()

  if (name === 'fullName') {
    if (!trimmedValue) return 'Vui lòng nhập họ và tên.'
    if (trimmedValue.length < 2) return 'Họ và tên cần có ít nhất 2 ký tự.'
    if (trimmedValue.length > 120) return 'Họ và tên không được quá 120 ký tự.'
  }

  if (name === 'email') {
    if (!trimmedValue) return 'Vui lòng nhập email.'
    if (!emailPattern.test(trimmedValue)) return 'Email chưa đúng định dạng.'
  }

  if (name === 'password') {
    if (!value) return 'Vui lòng nhập mật khẩu.'
    if (value.length < 8) return 'Mật khẩu cần có ít nhất 8 ký tự.'
    if (!/[A-Za-zÀ-ỹ]/.test(value) || !/\d/.test(value)) {
      return 'Mật khẩu cần có cả chữ và số.'
    }
    if (value.length > 72) return 'Mật khẩu không được quá 72 ký tự.'
  }
}

function getPasswordStrength(password: string) {
  if (!password) return { score: 0, label: '', level: 'weak' as StrengthLevel }

  let score = 0
  if (password.length >= 8) score += 1
  if (/[A-Za-zÀ-ỹ]/.test(password) && /\d/.test(password)) score += 1
  if (password.length >= 10 && /[^A-Za-zÀ-ỹ\d]/.test(password)) score += 1

  if (score >= 3) return { score: 3, label: 'Mạnh', level: 'strong' as StrengthLevel }
  if (score >= 2) return { score: 2, label: 'Khá mạnh', level: 'medium' as StrengthLevel }
  return { score: 1, label: 'Yếu', level: 'weak' as StrengthLevel }
}

export function RegisterPage() {
  const [values, setValues] = useState<FormValues>(initialValues)
  const [errors, setErrors] = useState<FormErrors>({})
  const [acceptedTerms, setAcceptedTerms] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [formError, setFormError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const alertRef = useRef<HTMLParagraphElement>(null)

  const passwordStrength = useMemo(
    () => getPasswordStrength(values.password),
    [values.password],
  )

  const focusAlert = () => {
    window.requestAnimationFrame(() => alertRef.current?.focus())
  }

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const name = event.target.name as FieldName
    const value = event.target.value

    setValues((current) => ({ ...current, [name]: value }))
    setSuccessMessage('')

    if (errors[name]) {
      setErrors((current) => ({
        ...current,
        [name]: validateField(name, value),
      }))
    }
  }

  const handleBlur = (event: ChangeEvent<HTMLInputElement>) => {
    const name = event.target.name as FieldName
    setErrors((current) => ({
      ...current,
      [name]: validateField(name, event.target.value),
    }))
  }

  const handleTermsChange = (event: ChangeEvent<HTMLInputElement>) => {
    setAcceptedTerms(event.target.checked)
    if (event.target.checked) {
      setErrors((current) => ({ ...current, terms: undefined }))
    }
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (isSubmitting) return

    const nextErrors: FormErrors = {
      fullName: validateField('fullName', values.fullName),
      email: validateField('email', values.email),
      password: validateField('password', values.password),
      terms: acceptedTerms
        ? undefined
        : 'Bạn cần đồng ý với điều khoản và chính sách bảo mật.',
    }

    const hasErrors = Object.values(nextErrors).some(Boolean)
    setErrors(nextErrors)
    setFormError('')
    setSuccessMessage('')

    if (hasErrors) {
      setFormError('Vui lòng kiểm tra lại các thông tin bên dưới.')
      focusAlert()
      return
    }

    setIsSubmitting(true)

    try {
      const response = await registerAccount({
        fullName: values.fullName.trim(),
        email: values.email.trim().toLowerCase(),
        password: values.password,
      })

      setSuccessMessage(
        response.message ?? 'Tạo tài khoản thành công. Bạn có thể đăng nhập ngay.',
      )
      setValues(initialValues)
      setAcceptedTerms(false)
      setErrors({})
    } catch (error) {
      if (error instanceof ApiError) {
        const apiFieldErrors: FormErrors = {}
        for (const detail of error.details) {
          if (detail.field === 'fullName' || detail.field === 'email' || detail.field === 'password') {
            apiFieldErrors[detail.field] = detail.message
          }
        }

        if (error.code === 'EMAIL_ALREADY_EXISTS') {
          apiFieldErrors.email = error.message
        }

        setErrors((current) => ({ ...current, ...apiFieldErrors }))
        setFormError(error.message)
      } else {
        setFormError('Đã xảy ra lỗi không mong muốn. Vui lòng thử lại.')
      }
      focusAlert()
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleBack = () => {
    if (window.history.length > 1) {
      window.history.back()
      return
    }
    window.location.assign('/')
  }

  return (
    <main className="app-shell">
      <section className="register-page" aria-labelledby="register-title">
        <button className="back-button" type="button" onClick={handleBack} aria-label="Quay lại">
          <ArrowLeftIcon className="icon" width="22" height="22" />
        </button>

        <div className="brand" aria-label="NutriScan">
          <span className="brand-mark" aria-hidden="true">
            <BrandIcon className="icon" width="27" height="27" />
          </span>
          <span>NutriScan</span>
        </div>

        <header className="page-heading">
          <h1 id="register-title">Tạo tài khoản</h1>
          <p>Bắt đầu nấu ăn thông minh cùng NutriScan</p>
        </header>

        <form className="register-form" onSubmit={handleSubmit} noValidate>
          {formError && (
            <p className="form-alert" role="alert" tabIndex={-1} ref={alertRef}>
              {formError}
            </p>
          )}

          {successMessage && (
            <p className="form-success" role="status" aria-live="polite">
              <CheckCircleIcon className="icon" width="20" height="20" />
              <span>{successMessage}</span>
            </p>
          )}

          <div className="form-field">
            <label className="field-label" htmlFor="fullName">Họ và tên</label>
            <div className="input-shell" data-invalid={Boolean(errors.fullName)}>
              <UserIcon className="input-icon" width="20" height="20" />
              <input
                id="fullName"
                name="fullName"
                type="text"
                value={values.fullName}
                onChange={handleChange}
                onBlur={handleBlur}
                placeholder="Nguyễn Minh Anh"
                autoComplete="name"
                aria-invalid={Boolean(errors.fullName)}
                aria-describedby={errors.fullName ? 'fullName-error' : undefined}
              />
            </div>
            {errors.fullName && (
              <p id="fullName-error" className="field-message field-error" role="alert">
                {errors.fullName}
              </p>
            )}
          </div>

          <div className="form-field">
            <label className="field-label" htmlFor="email">Email</label>
            <div className="input-shell" data-invalid={Boolean(errors.email)}>
              <MailIcon className="input-icon" width="20" height="20" />
              <input
                id="email"
                name="email"
                type="email"
                value={values.email}
                onChange={handleChange}
                onBlur={handleBlur}
                placeholder="ban@email.com"
                autoComplete="email"
                inputMode="email"
                spellCheck="false"
                aria-invalid={Boolean(errors.email)}
                aria-describedby={errors.email ? 'email-error' : undefined}
              />
            </div>
            {errors.email && (
              <p id="email-error" className="field-message field-error" role="alert">
                {errors.email}
              </p>
            )}
          </div>

          <div className="form-field">
            <label className="field-label" htmlFor="password">Mật khẩu</label>
            <div className="input-shell" data-invalid={Boolean(errors.password)}>
              <LockIcon className="input-icon" width="20" height="20" />
              <input
                id="password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                value={values.password}
                onChange={handleChange}
                onBlur={handleBlur}
                placeholder="Nhập mật khẩu"
                autoComplete="new-password"
                aria-invalid={Boolean(errors.password)}
                aria-describedby={errors.password ? 'password-error' : 'password-help'}
              />
              <button
                className="password-toggle"
                type="button"
                onClick={() => setShowPassword((current) => !current)}
                aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                aria-pressed={showPassword}
              >
                {showPassword ? (
                  <EyeOffIcon className="icon" width="20" height="20" />
                ) : (
                  <EyeIcon className="icon" width="20" height="20" />
                )}
              </button>
            </div>

            <div className="password-strength" aria-live="polite">
              <div className="strength-row" aria-label={passwordStrength.label ? `Độ mạnh mật khẩu: ${passwordStrength.label}` : undefined}>
                <div className="strength-track" aria-hidden="true">
                  {[1, 2, 3].map((segment) => (
                    <span
                      className="strength-segment"
                      data-active={passwordStrength.score >= segment}
                      data-level={passwordStrength.level}
                      key={segment}
                    />
                  ))}
                </div>
                <span className="strength-label">{passwordStrength.label}</span>
              </div>
              {errors.password ? (
                <p id="password-error" className="field-message field-error" role="alert">
                  {errors.password}
                </p>
              ) : (
                <p id="password-help" className="field-message">
                  Tối thiểu 8 ký tự, nên có cả chữ và số.
                </p>
              )}
            </div>
          </div>

          <div className="terms-field">
            <label className="terms-label">
              <input
                type="checkbox"
                checked={acceptedTerms}
                onChange={handleTermsChange}
                aria-invalid={Boolean(errors.terms)}
                aria-describedby={errors.terms ? 'terms-error' : undefined}
              />
              <span>
                Tôi đồng ý với <a className="inline-link" href="/terms">Điều khoản</a> và{' '}
                <a className="inline-link" href="/privacy">Chính sách bảo mật</a>
              </span>
            </label>
            {errors.terms && (
              <p id="terms-error" className="field-message field-error" role="alert">
                {errors.terms}
              </p>
            )}
          </div>

          <button className="primary-button" type="submit" disabled={isSubmitting}>
            {isSubmitting && <span className="spinner" aria-hidden="true" />}
            <span>{isSubmitting ? 'Đang đăng ký...' : 'Đăng ký'}</span>
          </button>

          <div className="divider" aria-hidden="true"><span>hoặc</span></div>

          <button
            className="google-button"
            type="button"
            disabled
            title="Backend chưa hỗ trợ đăng ký Google"
          >
            <GoogleIcon className="icon" width="20" height="20" />
            <span>Đăng ký với Google</span>
            <span className="coming-soon">Sắp có</span>
          </button>
        </form>

        <p className="login-prompt">
          Đã có tài khoản? <a className="login-link" href="/login">Đăng nhập</a>
        </p>
      </section>
    </main>
  )
}
