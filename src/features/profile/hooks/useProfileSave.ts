import { useCallback, useState } from 'react'
import type { ApiResponse } from '@/features/auth/types/auth'
import type { CurrentUser } from '@/features/user/types/user'
import { ApiError } from '@/shared/api/httpClient'
import { useAuth } from '@/shared/auth/authContextValue'


export function useProfileSave() {
  const { applyUser } = useAuth()
  const [isSaving, setIsSaving] = useState(false)
  const [saveError, setSaveError] = useState('')

  const save = useCallback(
    async (request: () => Promise<ApiResponse<CurrentUser>>): Promise<boolean> => {
      setIsSaving(true)
      setSaveError('')

      try {
        const response = await request()
        if (response.data) applyUser(response.data)
        return true
      } catch (error) {
        setSaveError(
          error instanceof ApiError
            ? error.message
            : 'Không lưu được thay đổi. Vui lòng thử lại.',
        )
        return false
      } finally {
        setIsSaving(false)
      }
    },
    [applyUser],
  )

  return { save, isSaving, saveError, clearSaveError: () => setSaveError('') }
}
