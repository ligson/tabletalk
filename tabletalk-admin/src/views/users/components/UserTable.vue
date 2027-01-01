<script setup lang="ts">
import { ref } from 'vue'
import { useSnapshot } from '../../../composables/useSnapshot'
import type { User } from '../../../types/admin'
import UserDetails from './UserDetails.vue'
import { useAccountActions } from '../useAccountActions'
import { useUserStatus } from '../useUserStatus'
defineProps<{ people: User[] }>()
const selected = ref('')
const { state, memberships } = useUserStatus()
const { toggle } = useAccountActions()
const { name, loading, updated } = useSnapshot()
const labels: Record<string, string> = {
  离线: 'default',
  已停用: 'red',
  大厅: 'green',
  对局中: 'cyan',
  候场中: 'gold',
}
</script>
<template>
  <a-table
    :data-source="people"
    row-key="id"
    :scroll="{ x: 720 }"
    :pagination="{
      pageSize: 10,
      hideOnSinglePage: true,
      showSizeChanger: false,
    }"
    :loading="loading && !updated"
  >
    <a-table-column title="编号" key="id"
      ><template #default="{ record: r }"
        >T-{{ r.id }}</template
      ></a-table-column
    >
    <a-table-column title="用户" key="name" :ellipsis="true"
      ><template #default="{ record: r }">{{
        name(r.id)
      }}</template></a-table-column
    >
    <a-table-column title="状态" key="status"
      ><template #default="{ record: r }"
        ><a-tag :color="labels[state(r)]">{{ state(r) }}</a-tag></template
      ></a-table-column
    >
    <a-table-column title="所在房间" key="room"
      ><template #default="{ record: r }">{{
        memberships.get(r.id)?.code || '—'
      }}</template></a-table-column
    >
    <a-table-column title="结算局数" data-index="games" />
    <a-table-column title="操作" key="action" :width="150"
      ><template #default="{ record: r }"
        ><a-button type="link" @click="selected = String(r.id)">详情</a-button
        ><a-button
          type="link"
          :danger="!r.disabled"
          :disabled="!r.disabled && memberships.has(r.id)"
          :title="memberships.has(r.id) ? '玩家退房后才可停用' : ''"
          @click="toggle(r)"
          >{{ r.disabled ? '恢复' : '停用' }}</a-button
        ></template
      ></a-table-column
    >
    <template #emptyText><a-empty description="暂无符合条件的用户" /></template>
  </a-table>
  <UserDetails v-model="selected" />
</template>
