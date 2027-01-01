<script setup lang="ts">
import { computed } from 'vue'
import { useSnapshot } from '../../composables/useSnapshot'
import { games } from '../../config/games'
import RoomTable from '../../components/rooms/RoomTable.vue'
import { useFilters, type Filters } from '../../composables/useFilters'
import ListFilters from '../../components/ListFilters.vue'
const props = defineProps<{ initial: Filters }>()
const { query, filter, match } = useFilters(props.initial)
const { data, name } = useSnapshot()
const rooms = computed(() =>
  data.value.rooms.filter(
    (r) =>
      match(r.code + ' ' + name(r.owner) + ' ' + games[r.game]) &&
      (filter.value === '全部' ||
        filter.value === (r.status === 'playing' ? '对局中' : '候场中')),
  ),
)
</script>
<template>
  <section class="panel">
    <ListFilters
      v-model:query="query"
      v-model:filter="filter"
      placeholder="搜索房号、房主或游戏"
      :choices="['全部', '候场中', '对局中']"
    />
    <RoomTable :rooms="rooms" />
  </section>
</template>
