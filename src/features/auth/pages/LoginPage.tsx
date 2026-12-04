
import { loginAccount } from '@/features/auth/api/authApi'
import { ApiError } from '@/shared/api/httpClient'
import { useRef, useState, type FormEvent } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '@/shared/auth/AuthContext'
import {
  ArrowLeftIcon,
  BrandIcon,
  EyeIcon,
  EyeOffIcon,
  GoogleIcon,
  LockIcon,
  MailIcon,
} from '@/shared/components/Icons'
import './LoginPage.css'

export function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [rememberMe, setRememberMe] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [successMessage, setSuccessMessage] = useState('')
  const [formError, setFormError] = useState('')
  const alertRef = useRef<HTMLParagraphElement>(null)

  const focusAlert = () => {
    window.requestAnimationFrame(() => alertRef.current?.focus())
  }

  const [errors, setErrors] = useState<{
    email?: string
    password?: string
  }>({})

const { login } = useAuth()
const navigate = useNavigate()
const location = useLocation()

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (isSubmitting) return

    const nextErrors: {
      email?: string
      password?: string
    } = {}

    setFormError('')
    setSuccessMessage('')

    if (!email.trim()) {
      nextErrors.email = 'Vui lòng nhập email.'
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextErrors.email = 'Email chưa đúng định dạng.'
    }

    if (!password) {
      nextErrors.password = 'Vui lòng nhập mật khẩu.'
    }

    setErrors(nextErrors)

    if (Object.keys(nextErrors).length > 0) {
      const firstInvalid = nextErrors.email ? 'login-email' : 'login-password'
      window.requestAnimationFrame(() =>
        document.getElementById(firstInvalid)?.focus(),
      )
      return
    }

    setIsSubmitting(true)

    try {
      const response = await loginAccount({ email, password })

      if (!response?.success || !response.data?.accessToken) {
        setFormError(response?.message ?? 'Đăng nhập thất bại.')
        focusAlert()
        return
      }

      setPassword('')
      setErrors({})

      await login(response.data.accessToken, response.data.refreshToken)

      const from = (location.state as { from?: string } | null)?.from ?? '/'
      navigate(from, { replace: true })
    } catch (error) {
      if (error instanceof ApiError) {
        setFormError(error.message)

        const apiFieldErrors: {
          email?: string
          password?: string
        } = {}

        for (const detail of error.details) {
          if (detail.field === 'email') {
            apiFieldErrors.email = detail.message
          }

          if (detail.field === 'password') {
            apiFieldErrors.password = detail.message
          }
        }

        setErrors(apiFieldErrors)
      } else {
        setFormError(
          'Đã xảy ra lỗi không mong muốn. Vui lòng thử lại.',
        )
      }

      focusAlert()
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleBack = () => {
    if (window.history.length > 1) {
      window.history.back()
    } else {
      window.location.assign('/')
    }
  }

  return (
    <main className="app-shell">
      <section
        className="register-page login-page"
        aria-labelledby="login-title"
      >
        <button
          className="back-button"
          type="button"
          onClick={handleBack}
          aria-label="Quay lại"
        >
          <ArrowLeftIcon
            className="icon"
            width="22"
            height="22"
          />
        </button>

        <div className="brand" aria-label="NutriScan">
          <span className="brand-mark" aria-hidden="true">
            <BrandIcon
              className="icon"
              width="27"
              height="27"
            />
          </span>
          <span>NutriScan</span>
        </div>

        <header className="page-heading">
          <h1 id="login-title">Chào mừng trở lại!</h1>
          <p>Tiếp tục hành trình nấu ăn thông minh</p>
        </header>

        <form
          className="register-form login-form"
          onSubmit={handleSubmit}
          noValidate
        >
          {formError && (
            <p className="form-alert" role="alert" tabIndex={-1} ref={alertRef}>
              {formError}
            </p>
          )}

          {successMessage && (
            <p
              className="form-success"
              role="status"
              aria-live="polite"
            >
              {successMessage}
            </p>
          )}

          <div className="form-field">
            <label
              className="field-label"
              htmlFor="login-email"
            >
              Email
            </label>

            <div
              className="input-shell"
              data-invalid={Boolean(errors.email)}
            >
              <MailIcon
                className="input-icon"
                width="20"
                height="20"
              />

              <input
                id="login-email"
                name="email"
                type="email"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value)
                  setErrors((current) => ({
                    ...current,
                    email: undefined,
                  }))
                  setFormError('')
                  setSuccessMessage('')
                }}
                placeholder="ban@email.com"
                autoComplete="email"
                inputMode="email"
                spellCheck={false}
                disabled={isSubmitting}
                aria-invalid={Boolean(errors.email)}
                aria-describedby={
                  errors.email
                    ? 'login-email-error'
                    : undefined
                }
              />
            </div>

            {errors.email && (
              <p
                id="login-email-error"
                className="field-message field-error"
                role="alert"
              >
                {errors.email}
              </p>
            )}
          </div>

          <div className="form-field">
            <label
              className="field-label"
              htmlFor="login-password"
            >
              Mật khẩu
            </label>

            <div
              className="input-shell"
              data-invalid={Boolean(errors.password)}
            >
              <LockIcon
                className="input-icon"
                width="20"
                height="20"
              />

              <input
                id="login-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value)
                  setErrors((current) => ({
                    ...current,
                    password: undefined,
                  }))
                  setFormError('')
                  setSuccessMessage('')
                }}
                placeholder="Nhập mật khẩu"
                autoComplete="current-password"
                disabled={isSubmitting}
                aria-invalid={Boolean(errors.password)}
                aria-describedby={
                  errors.password
                    ? 'login-password-error'
                    : undefined
                }
              />

              <button
                className="password-toggle"
                type="button"
                onClick={() =>
                  setShowPassword((current) => !current)
                }
                aria-label={
                  showPassword
                    ? 'Ẩn mật khẩu'
                    : 'Hiện mật khẩu'
                }
                aria-pressed={showPassword}
              >
                {showPassword ? (
                  <EyeOffIcon
                    className="icon"
                    width="20"
                    height="20"
                  />
                ) : (
                  <EyeIcon
                    className="icon"
                    width="20"
                    height="20"
                  />
                )}
              </button>
            </div>

            {errors.password && (
              <p
                id="login-password-error"
                className="field-message field-error"
                role="alert"
              >
                {errors.password}
              </p>
            )}
          </div>

          <div className="login-options">
            <label
              className="remember-label"
              title="Chức năng ghi nhớ phiên chưa được hỗ trợ"
            >
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(event) =>
                  setRememberMe(event.target.checked)
                }
                disabled
              />
              <span>Ghi nhớ tôi</span>
            </label>

            <button
              className="forgot-password"
              type="button"
              onClick={() => {
                setSuccessMessage('')
                setFormError(
                  'Chức năng quên mật khẩu đang được phát triển.',
                )
              }}
            >
              Quên mật khẩu?
            </button>
          </div>

          <button
            className="primary-button"
            type="submit"
            disabled={isSubmitting}
          >
            {isSubmitting && (
              <span
                className="spinner"
                aria-hidden="true"
              />
            )}

            <span>
              {isSubmitting
                ? 'Đang đăng nhập...'
                : 'Đăng nhập'}
            </span>
          </button>

          <div className="divider" aria-hidden="true">
            <span>hoặc</span>
          </div>

          <button
            className="google-button"
            type="button"
            disabled
            title="Chưa kết nối Google OAuth2"
          >
            <GoogleIcon
              className="icon"
              width="20"
              height="20"
            />
            <span>Đăng nhập với Google</span>
            <span className="coming-soon">Sắp có</span>
          </button>
        </form>

        <p className="login-prompt">
          Chưa có tài khoản?{' '}
          <a className="login-link" href="/register">
            Đăng ký ngay
          </a>
        </p>
      </section>
    </main>
  )
}
