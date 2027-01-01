import { request } from './http'
import type { Captcha, PasswordChange } from '../types/admin'
export const getCaptcha = () => request<Captcha>('auth/captcha')
export const signIn = (body: {
  username: string
  password: string
  captchaId: string
  captchaCode: string
}) => request<{ token: string }>('admin/login', '', body)
export const signOut = (token: string) => request('admin/logout', token, {})

export const changePassword = (token: string, body: PasswordChange) =>
  request('admin/password', token, body)
