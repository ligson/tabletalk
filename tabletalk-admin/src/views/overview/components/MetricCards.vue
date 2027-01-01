<script setup lang="ts">
import { computed } from 'vue'
import {
  TeamOutlined,
  WifiOutlined,
  LayoutOutlined,
  ThunderboltOutlined,
  RightOutlined,
} from '@ant-design/icons-vue'
import { useSnapshot } from '../../../composables/useSnapshot'
import type { Navigate } from '../../../config/menu'
defineProps<{ go: Navigate }>()
const { data, updated } = useSnapshot()
const metrics = computed(() => [
  {
    title: '注册用户',
    value: data.value.users.length,
    icon: TeamOutlined,
    to: 'users' as const,
    key: '全部',
  },
  {
    title: '在线用户',
    value: data.value.users.filter((u) => u.online).length,
    icon: WifiOutlined,
    to: 'users' as const,
    key: '在线',
  },
  {
    title: '当前房间',
    value: data.value.rooms.length,
    icon: LayoutOutlined,
    to: 'rooms' as const,
    key: '全部',
  },
  {
    title: '对局中房间',
    value: data.value.rooms.filter((r) => r.status === 'playing').length,
    icon: ThunderboltOutlined,
    to: 'rooms' as const,
    key: '对局中',
  },
])
</script>
<template>
  <div class="metrics">
    <button v-for="m in metrics" :key="m.title" @click="go(m.to, m.key)">
      <component :is="m.icon" /><span>{{ m.title }}</span
      ><strong>{{ updated ? m.value : '—' }}</strong
      ><RightOutlined />
    </button>
  </div>
</template>
<style scoped>
.metrics {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 16px;
}
.metrics button {
  background: white;
  border: 1px solid #e5ebed;
  border-radius: 15px;
  box-shadow: 0 3px 8px #163c3604;
}
.metrics button {
  text-align: left;
  padding: 22px;
  position: relative;
  color: #62757b;
}
.metrics strong {
  display: block;
  font-size: 32px;
  margin: 15px 0 0;
  color: #153a37;
  font-variant-numeric: tabular-nums;
}
.metrics .anticon:first-child {
  color: #1b846f;
  margin-right: 10px;
  font-size: 18px;
}
.metrics .anticon:last-child {
  position: absolute;
  right: 22px;
  bottom: 30px;
  color: #a5b3b7;
}
.metrics button:hover {
  background: #f4fbf9;
  border-color: #89c4b7;
}
@media (max-width: 1050px) {
  .metrics {
    grid-template-columns: 1fr 1fr;
  }
}
@media (max-width: 760px) {
  .metrics {
    gap: 8px;
  }
  .metrics button {
    padding: 14px;
  }
}
</style>
