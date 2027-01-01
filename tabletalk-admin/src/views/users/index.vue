<script setup lang="ts">
import { computed } from 'vue'
import { useSnapshot } from '../../composables/useSnapshot'
import UserTable from './components/UserTable.vue'
import { useUserStatus } from './useUserStatus'
import { useFilters, type Filters } from '../../composables/useFilters'
import ListFilters from '../../components/ListFilters.vue'
const props = defineProps<{ initial: Filters }>()
const { query, filter, match } = useFilters(props.initial)
const { data } = useSnapshot()
const { state } = useUserStatus()
const people = computed(() =>
  data.value.users.filter(
    (u) =>
      match('T-' + u.id + ' ' + u.username + ' ' + u.email) &&
      (filter.value === '全部' ||
        filter.value === state(u) ||
        (filter.value === '在线' && u.online)),
  ),
)
</script>
<template>
  <section class="panel">
    <ListFilters
      v-model:query="query"
      v-model:filter="filter"
      placeholder="搜索编号、用户名或邮箱"
      :choices="['全部', '在线', '大厅', '候场中', '对局中', '离线', '已停用']"
    />
    <UserTable :people="people" />
  </section>
</template>
