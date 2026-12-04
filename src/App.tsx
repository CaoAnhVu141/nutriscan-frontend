import { useEffect } from 'react'
import { RegisterPage } from '@/features/auth/pages/RegisterPage'
import { LoginPage } from '@/features/auth/pages/LoginPage'
import './App.css'

function App() {
  const isLogin = window.location.pathname === '/login'

  useEffect(() => {
    document.title = isLogin
      ? 'Đăng nhập | NutriScan'
      : 'Đăng ký | NutriScan'
  }, [isLogin])

  return isLogin ? <LoginPage /> : <RegisterPage />
}

export default App