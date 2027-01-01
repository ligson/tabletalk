<script setup lang="ts">
import { computed, ref } from 'vue'
import { useSnapshot } from '../../composables/useSnapshot'
import { games } from '../../config/games'
const selected = defineModel<string>({ required: true })
const { data, name, users } = useSnapshot()
const detail = computed(() =>
  data.value.rooms.find((r) => r.code === selected.value),
)
</script>
<template>
  <a-drawer
    :open="!!selected"
    title="房间详情"
    @close="selected = ''"
    width="min(400px, 100vw)"
  >
    <template v-if="detail">
      <h2>{{ games[detail.game] }} · {{ detail.code }}</h2>
      <p>
        第 {{ detail.round }} 局　{{
          detail.status === 'playing' ? '对局中' : '候场中'
        }}
      </p>
      <div class="seat" v-for="(s, i) in detail.seats" :key="i">
        <span>{{ i + 1 }}　{{ s.id ? name(s.id) : '空位' }}</span>
        <template v-if="s.id"
          ><small>{{
            s.id === detail.owner
              ? '房主'
              : detail.status === 'waiting'
                ? s.ready
                  ? '已准备'
                  : '未准备'
                : '玩家'
          }}</small
          ><a-tag :color="users.get(s.id)?.online ? 'green' : 'default'">{{
            users.get(s.id)?.online ? '在线' : '离线'
          }}</a-tag></template
        >
      </div>
    </template>
    <a-empty v-else description="记录已失效" />
  </a-drawer>
</template>
<style scoped>
.seat {
  display: flex;
  align-items: center;
  gap: 12px;
  justify-content: space-between;
  padding: 18px 0;
  border-bottom: 1px solid #eee;
}
.seat span:first-child {
  flex: 1;
  overflow-wrap: anywhere;
}
</style>
