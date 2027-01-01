import type { User } from '../../types/admin'
import { useSnapshot } from '../../composables/useSnapshot'
export function useUserStatus() {
  const { memberships } = useSnapshot()
  function state(u: User) {
    if (u.disabled) return '已停用'
    if (!u.online) return '离线'
    const r = memberships.value.get(u.id)
    return r ? (r.status === 'playing' ? '对局中' : '候场中') : '大厅'
  }
  return { memberships, state }
}
