<script setup lang="ts">
import { computed } from 'vue'
import { useSnapshot } from '../../../composables/useSnapshot'
import { useUserStatus } from '../useUserStatus'
const selected = defineModel<string>({ required: true })
const { users, name } = useSnapshot()
const { state, memberships } = useUserStatus()
const user = computed(() => users.value.get(Number(selected.value)))
</script>
<template>
  <a-drawer
    :open="!!selected"
    title="用户详情"
    @close="selected = ''"
    width="min(400px, 100vw)"
  >
    <template v-if="user">
      <h2>{{ name(user.id) }}</h2>
      <p>编号　T-{{ user.id }}</p>
      <p>状态　{{ state(user) }}</p>
      <p>联机结算　{{ user.games }} 局</p>
      <p>所在房间　{{ memberships.get(user.id)?.code || '无' }}</p>
      <p v-if="memberships.has(user.id)">玩家退房后才能停用账号。</p>
    </template>
    <a-empty v-else description="记录已失效" />
  </a-drawer>
</template>
