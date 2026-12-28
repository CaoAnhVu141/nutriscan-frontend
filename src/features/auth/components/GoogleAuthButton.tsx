import { useState } from 'react'
import { GoogleLogin } from '@react-oauth/google'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@/shared/auth/authContextValue'
import { googleLoginAccount } from '@/features/auth/api/authApi'
import './GoogleAuthButton.css'

type Props = {
  mode?: 'login' | 'register'
  disabled?: boolean
}

export default function GoogleAuthButton({
  mode = 'login',
  disabled = false,
}: Props) {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const googleAuthReady = import.meta.env.VITE_GOOGLE_AUTH_ENABLED === 'true' && Boolean(import.meta.env.VITE_GOOGLE_CLIENT_ID)

  if (!googleAuthReady) {
    return (
      <div className="google-auth">
        <button className="google-auth-placeholder" type="button" disabled aria-describedby="google-auth-hint">
          <span className="google-auth-mark" aria-hidden="true">G</span>
          <span>{mode === 'register' ? 'Đăng ký với Google' : 'Tiếp tục với Google'}</span>
          <span className="google-auth-badge">Sắp ra mắt</span>
        </button>
        <p id="google-auth-hint" className="google-auth-hint">Tính năng đăng nhập Google đang được hoàn thiện.</p>
      </div>
    )
  }

  return (
    <div className="google-auth">
      {disabled ? (
        <p className="google-auth-hint">Vui lòng đồng ý điều khoản trước khi đăng ký.</p>
      ) : loading ? (
        <p className="google-auth-hint" role="status">Đang xác thực Google...</p>
      ) : (
        <GoogleLogin
          theme="outline"
          size="large"
          shape="rectangular"
          text={mode === 'register' ? 'signup_with' : 'signin_with'}
          onSuccess={async (response) => {
            setError('')

            if (!response.credential) {
              setError('Không nhận được thông tin xác thực Google.')
              return
            }

            setLoading(true)

            try {
              const result = await googleLoginAccount(
                response.credential,
              )

              if (!result.success || !result.data) {
                throw new Error(
                  result.message || 'Đăng nhập Google thất bại.',
                )
              }

              await login(
                result.data.accessToken,
                result.data.refreshToken,
              )

              navigate('/', { replace: true })
            } catch (err) {
              setError(
                err instanceof Error
                  ? err.message
                  : 'Đăng nhập Google thất bại.',
              )
            } finally {
              setLoading(false)
            }
          }}
          onError={() => {
            setError('Không thể đăng nhập bằng Google.')
          }}
        />
      )}

      {error && (
        <p role="alert" className="google-auth-error">
          {error}
        </p>
      )}
    </div>
  )
}
