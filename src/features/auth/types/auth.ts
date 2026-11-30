export interface RegisterPayload {
  fullName: string
  email: string
  password: string
}

export interface RegisteredUser {
  id: number
  email: string
  fullName: string | null
  avatarUrl: string | null
  createdAt: string
}

export interface ApiResponse<T> {
  success: boolean
  message: string | null
  data: T | null
}
