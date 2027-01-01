<script setup lang="ts">
import { ref } from 'vue'
import { menu, type MenuKey } from '../config/menu'
import {
  Dropdown as ADropdown,
  Menu as AMenu,
  MenuItem as AMenuItem,
} from 'ant-design-vue'
import { DownOutlined, LockOutlined } from '@ant-design/icons-vue'
import PasswordDialog from './components/PasswordDialog.vue'
import Sidebar from './components/Sidebar.vue'
import RefreshBar from './components/RefreshBar.vue'
import { provideSnapshot } from '../composables/useSnapshot'
const props = defineProps<{ token: string; username: string; error: string }>()
const emit = defineEmits<{
  logout: []
  changed: []
  failed: [error: unknown]
  refreshed: []
}>()
provideSnapshot(
  props.token,
  (e) => emit('failed', e),
  () => emit('refreshed'),
)
const editingPassword = ref(false)
const page = ref<MenuKey>('overview')
const initial = ref({ filter: '全部', query: '' })
const revision = ref(0)
function go(to: MenuKey, filter = '全部', query = '') {
  page.value = to
  initial.value = { filter, query }
  revision.value++
}
</script>
<template>
  <div class="shell">
    <Sidebar :page="page" @navigate="go" @logout="emit('logout')" />
    <main>
      <header>
        <span
          >管理后台 &nbsp; / &nbsp;
          <strong>{{ menu[page].label }}</strong></span
        >
        <a-dropdown :trigger="['click']" placement="bottomRight">
          <button class="flex" aria-label="管理员菜单">
            <i class="avatar">{{ username.slice(0, 1).toUpperCase() }}</i>
            {{ username }} <DownOutlined />
          </button>
          <template #overlay>
            <a-menu>
              <a-menu-item key="password" @click="editingPassword = true"
                ><LockOutlined /> 修改密码</a-menu-item
              >
            </a-menu>
          </template>
        </a-dropdown>
        <PasswordDialog
          v-model:open="editingPassword"
          :token="token"
          @changed="emit('changed')"
          @failed="emit('failed', $event)"
        />
      </header>
      <article>
        <div class="title">
          <h1>{{ menu[page].title }}</h1>
          <RefreshBar />
        </div>
        <a-alert
          v-if="error"
          type="error"
          show-icon
          :message="error + '，请刷新重试'"
          style="margin-bottom: 16px"
        />
        <component
          :is="menu[page].view"
          :key="revision"
          :initial="initial"
          @navigate="go"
        />
        <small
          >最近 15 秒内有联机活动的玩家计为在线。离线人机对局不计入统计。</small
        >
      </article>
    </main>
  </div>
</template>
<style scoped>
.shell {
  display: grid;
  grid-template-columns: 215px minmax(0, 1fr);
  min-height: 100dvh;
}
header {
  display: flex;
  align-items: center;
  gap: 12px;
  justify-content: space-between;
  background: white;
  padding: 0 4%;
  height: 68px;
  color: #657479;
  border-bottom: 1px solid #e4eaed;
}
header strong {
  color: #173439;
}
.avatar {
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
article {
  max-width: 1440px;
  margin: auto;
  padding: 34px 4%;
}
@media (max-width: 760px) {
  .shell {
    display: block;
  }
  header {
    height: 50px;
    font-size: 12px;
  }
  article {
    padding: 20px 12px;
  }
}
</style>
