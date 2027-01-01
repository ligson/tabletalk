<script setup lang="ts">
import zhCN from 'ant-design-vue/es/locale/zh_CN'
import Login from './views/login/index.vue'
import AdminLayout from './layouts/AdminLayout.vue'
import { useSession } from './composables/useSession'
const { username, token, loginError, error, start, failed, reset, logout } =
  useSession()
</script>
<template>
  <a-config-provider
    :locale="zhCN"
    :theme="{
      token: {
        colorPrimary: '#147969',
        borderRadius: 9,
        fontFamily: 'Inter, PingFang SC, Microsoft YaHei, sans-serif',
      },
    }"
  >
    <Login v-if="!token" :notice="loginError" @login="start" />
    <AdminLayout
      v-else
      :token="token"
      :username="username"
      :error="error"
      @logout="logout"
      @changed="reset"
      @failed="failed"
      @refreshed="error = ''"
    />
  </a-config-provider>
</template>
