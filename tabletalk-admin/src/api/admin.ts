import { request } from './http'
import type { Snapshot } from '../types/admin'
export const fetchSnapshot = (token: string) =>
  request<Snapshot>('admin/snapshot', token)
export const setDisabled = (token: string, id: number, disabled: boolean) =>
  request('admin/users/' + id + (disabled ? '/disable' : '/enable'), token, {})
