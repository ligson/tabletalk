<script setup lang="ts">
import { RightOutlined } from '@ant-design/icons-vue'
import { useSnapshot } from '../../composables/useSnapshot'
import type { Navigate } from '../../config/menu'
import RoomTable from '../../components/rooms/RoomTable.vue'
import MetricCards from './components/MetricCards.vue'
import GameDistribution from './components/GameDistribution.vue'
defineOptions({ inheritAttrs: false })
const emit = defineEmits<{ navigate: Parameters<Navigate> }>()
const go: Navigate = (...args) => emit('navigate', ...args)
const { data } = useSnapshot()
</script>
<template>
  <MetricCards :go="go" /><GameDistribution :go="go" />
  <section class="panel">
    <div class="title">
      <h2>当前房间</h2>
      <a-button type="link" @click="go('rooms')"
        >查看全部 <RightOutlined
      /></a-button>
    </div>
    <RoomTable :rooms="data.rooms" compact />
  </section>
</template>
