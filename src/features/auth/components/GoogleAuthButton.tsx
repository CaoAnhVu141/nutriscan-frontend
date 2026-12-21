import { useState } from 'react'
import { GoogleLogin } from '@react-oauth/google'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@/shared/auth/authContextValue'
import { googleLoginAccount } from '@/features/auth/api/authApi'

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

  if (!import.meta.env.VITE_GOOGLE_CLIENT_ID) {
    return <p>Google chưa được cấu hình.</p>
  }


  return (
    <div style={{ width: '100%', textAlign: 'center' }}>
      {disabled ? (
        <p>Vui lòng đồng ý điều khoản trước khi đăng ký.</p>
      ) : loading ? (
        <p>Đang xác thực Google...</p>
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
        <p role="alert" style={{ color: '#dc2626', fontSize: 13 }}>
          {error}
        </p>
      )}
    </div>
  )
}
