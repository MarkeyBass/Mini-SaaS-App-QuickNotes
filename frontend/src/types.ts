export type User = {
  id: number
  email: string
  name?: string
}

export type Note = {
  id: number
  userId: number
  title: string
  content: string
  tags: string[]
  createdAt: string
  updatedAt: string
}

export type AuthResponse = {
  accessToken: string
  user?: User
}
