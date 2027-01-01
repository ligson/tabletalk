<script setup lang="ts">
import { games } from '../../../config/games'
import { useSnapshot } from '../../../composables/useSnapshot'
import type { Navigate } from '../../../config/menu'
defineProps<{ go: Navigate }>()
const { data, updated } = useSnapshot()
const pieces: Record<string, string> = {
  mahjong: '中',
  xiangqi: '帥',
  go: '●',
  gomoku: '◐',
}
</script>
<template>
  <section class="panel">
    <div class="title">
      <h2>游戏开桌分布</h2>
      <small>统计候场和对局中的房间</small>
    </div>
    <div class="distribution">
      <button
        v-for="(label, g) in games"
        :key="g"
        @click="go('rooms', '全部', label)"
      >
        <i :class="g">{{ pieces[g] }}</i>
        <span>{{ label }}</span><strong>{{
          updated ? data.rooms.filter((r) => r.game === g).length : '—'
        }}</strong>
        桌
      </button>
    </div>
  </section>
</template>
<style scoped>
.distribution i {
  display: grid;
  place-items: center;
  background: #e2f3ee;
  color: #167965;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  font-style: normal;
  font-weight: bold;
}
.distribution {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 16px;
}
.distribution button:hover {
  background: #f4fbf9;
  border-color: #89c4b7;
}
.distribution button {
  display: flex;
  align-items: center;
  gap: 10px;
  background: #f6f8f9;
  border-radius: 10px;
  padding: 14px;
  color: #728588;
  font-size: 13px;
}
.distribution span {
  font-size: 14px;
  color: #193339;
}
.distribution strong {
  margin-left: auto;
  color: #193339;
  font-size: 20px;
}
.distribution i {
  font-size: 20px;
  background: #e1e9ef;
  color: #254357;
}
.distribution .xiangqi,
.distribution .mahjong {
  font-family: serif;
  color: #a34832;
  background: #f5e5cc;
}
.distribution .mahjong {
  border-radius: 6px;
  background: white;
  box-shadow: 0 3px #3d9681;
}
@media (max-width: 1050px) {
  .distribution {
    grid-template-columns: 1fr 1fr;
  }
}
@media (max-width: 760px) {
  .distribution {
    gap: 8px;
  }
  .distribution button {
    padding: 7px;
    gap: 5px;
  }
  .distribution span {
    font-size: 13px;
  }
  .distribution i {
    width: 24px;
    height: 24px;
    font-size: 16px;
  }
}
</style>
