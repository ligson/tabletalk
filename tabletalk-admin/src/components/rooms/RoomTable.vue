<script setup lang="ts">
import { ref } from 'vue'
import { useSnapshot } from '../../composables/useSnapshot'
import type { Room } from '../../types/admin'
import { games } from '../../config/games'
import RoomDetails from './RoomDetails.vue'
defineProps<{ rooms: Room[]; compact?: boolean }>()
const selected = ref('')
const { name, updated, loading } = useSnapshot()
</script>
<template>
  <a-table
    :data-source="!compact ? rooms : rooms.slice(0, 5)"
    row-key="code"
    :scroll="{ x: 680 }"
    :pagination="
      !compact
        ? {
            pageSize: 10,
            hideOnSinglePage: true,
            showSizeChanger: false,
          }
        : false
    "
    :loading="loading && !updated"
  >
    <a-table-column title="房号" data-index="code" />
    <a-table-column title="游戏" key="game"
      ><template #default="{ record: r }">{{
        games[r.game]
      }}</template></a-table-column
    >
    <a-table-column title="房主" key="owner" :ellipsis="true"
      ><template #default="{ record: r }">{{
        name(r.owner)
      }}</template></a-table-column
    >
    <a-table-column title="人数" key="count"
      ><template #default="{ record: r }"
        >{{ r.seats.filter((s: { id: number }) => s.id).length }} /
        {{ r.seats.length }}</template
      ></a-table-column
    >
    <a-table-column title="状态" key="stage"
      ><template #default="{ record: r }"
        ><a-tag :color="r.status === 'playing' ? 'cyan' : 'gold'">{{
          r.status === 'playing' ? '对局中' : '候场中'
        }}</a-tag></template
      ></a-table-column
    >
    <a-table-column title="操作" key="detail"
      ><template #default="{ record: r }"
        ><a-button type="link" @click="selected = r.code"
          >查看</a-button
        ></template
      ></a-table-column
    >
    <template #emptyText
      ><a-empty :description="updated ? '暂无符合条件的房间' : '等待数据'"
    /></template>
  </a-table>
  <RoomDetails v-model="selected" />
</template>
