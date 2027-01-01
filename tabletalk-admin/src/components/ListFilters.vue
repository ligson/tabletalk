<script setup lang="ts">
import { SearchOutlined } from '@ant-design/icons-vue'
defineProps<{ placeholder: string; choices: string[] }>()
const query = defineModel<string>('query', { required: true })
const filter = defineModel<string>('filter', { required: true })
function reset() {
  query.value = ''
  filter.value = '全部'
}
</script>
<template>
  <div class="filters flex">
    <a-input v-model:value="query" allow-clear :placeholder="placeholder"
      ><template #prefix><SearchOutlined /></template
    ></a-input>
    <a-select
      v-model:value="filter"
      :options="choices.map((value) => ({ value }))"
      style="min-width: 110px"
    />
    <a-button @click="reset">重置</a-button>
  </div>
</template>
<style scoped>
.filters {
  margin-bottom: 22px;
}
.filters .ant-input-affix-wrapper {
  max-width: 340px;
}
@media (max-width: 760px) {
  .filters {
    flex-wrap: wrap;
  }
}
</style>
