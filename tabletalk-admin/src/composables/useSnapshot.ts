import {
  computed,
  ref,
  onMounted,
  onUnmounted,
  provide,
  inject,
  type InjectionKey,
} from 'vue'
import type { Snapshot, Room } from '../types/admin'
import { fetchSnapshot, setDisabled } from '../api/admin'

function createSnapshot(
  key: string,
  failed: (e: unknown) => void,
  refreshed: () => void,
) {
  const updated = ref(''),
    auto = ref(true),
    loading = ref(false)
  const data = ref<Snapshot>({ users: [], rooms: [] })
  const users = computed(() => new Map(data.value.users.map((u) => [u.id, u])))
  const memberships = computed(() => {
    const map = new Map<number, Room>()
    for (const room of data.value.rooms)
      for (const seat of room.seats) if (seat.id) map.set(seat.id, room)
    return map
  })
  function name(id: number) {
    const u = users.value.get(id)
    return u?.username || u?.email || 'T-' + id
  }
  let seq = 0
  async function refresh() {
    const id = ++seq

    loading.value = true
    try {
      const snapshot = await fetchSnapshot(key)
      if (id !== seq) return
      data.value = snapshot
      updated.value = new Date().toLocaleTimeString('zh-CN', { hour12: false })
      refreshed()
    } catch (e) {
      if (id === seq) failed(e)
    } finally {
      if (id === seq) loading.value = false
    }
  }
  let timer: number
  onMounted(() => {
    void refresh()
    timer = window.setInterval(() => {
      if (auto.value && !document.hidden && !loading.value) void refresh()
    }, 10000)
  })

  onUnmounted(() => {
    seq++
    clearInterval(timer)
  })
  const changeAccess = (id: number, disabled: boolean) =>
    setDisabled(key, id, disabled)
  return {
    changeAccess,
    data,
    users,
    memberships,
    name,
    updated,
    auto,
    loading,
    refresh,
    failed,
  }
}
const snapshotKey: InjectionKey<ReturnType<typeof createSnapshot>> =
  Symbol('admin-snapshot')
export function provideSnapshot(...args: Parameters<typeof createSnapshot>) {
  const store = createSnapshot(...args)
  provide(snapshotKey, store)
  return store
}
export function useSnapshot() {
  const store = inject(snapshotKey)
  if (!store) throw new Error('缺少后台布局提供的快照')
  return store
}
