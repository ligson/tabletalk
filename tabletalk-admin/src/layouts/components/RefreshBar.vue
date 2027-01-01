<script setup lang="ts">
import { ReloadOutlined } from '@ant-design/icons-vue'
import { useSnapshot } from '../../composables/useSnapshot'
const { updated, auto, loading, refresh } = useSnapshot()
</script>
<template>
  <div class="flex">
    <small>{{ updated ? '更新于 ' + updated : '等待更新' }}</small><a-switch
      size="small"
      v-model:checked="auto"
    />10 秒刷新<a-button aria-label="刷新" :loading="loading" @click="refresh"
      ><ReloadOutlined
    /></a-button>
  </div>
</template>
