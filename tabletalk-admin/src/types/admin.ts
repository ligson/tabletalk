export interface User {
  id: number
  username: string
  email: string
  games: number
  online: boolean
  disabled: boolean
}
export interface Room {
  code: string
  game: string
  owner: number
  round: number
  status: 'waiting' | 'playing'
  seats: { id: number; ready: boolean }[]
}
export interface Snapshot {
  users: User[]
  rooms: Room[]
}
export type Captcha = { captchaId: string; question: string }

export interface PasswordChange {
  currentPassword: string
  newPassword: string
}
