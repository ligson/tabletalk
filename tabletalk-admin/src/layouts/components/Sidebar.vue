<script setup lang="ts">
import { LogoutOutlined } from '@ant-design/icons-vue'
import Brand from '../../components/Brand.vue'
import { menu, type MenuKey } from '../../config/menu'
defineProps<{ page: MenuKey }>()
const emit = defineEmits<{ navigate: [page: MenuKey]; logout: [] }>()
</script>
<template>
  <aside>
    <Brand />
    <button
      v-for="(item, key) in menu"
      :key="key"
      :class="{ active: page === key }"
      @click="emit('navigate', key)"
    >
      <component :is="item.icon" />{{ item.label }}
    </button>
    <button class="logout" @click="emit('logout')">
      <LogoutOutlined /> 退出登录
    </button>
  </aside>
</template>
<style scoped>
aside {
  background: #103c38;
  padding: 30px 16px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  color: #b7d0cd;
}
aside .brand {
  margin: 0 8px 38px;
}
aside button {
  display: flex;
  align-items: center;
  gap: 13px;
  padding: 15px 18px;
  border-radius: 9px;
  font-size: 15px;
}
aside button:hover,
aside .active {
  background: #1b584e;
  color: white;
}
aside .active {
  box-shadow: inset 3px 0 #87deba;
}
aside .logout {
  margin-top: auto;
}
aside .aitem.icon {
  font-size: 18px;
}
@media (max-width: 760px) {
  aside .brand {
    display: none;
  }
  aside {
    flex-direction: row;
    padding: 10px 6px;
    gap: 0;
    justify-content: space-between;
  }
  aside button {
    font-size: 13px;
    gap: 4px;
    padding: 11px 6px;
  }
  aside .aitem.icon {
    font-size: 14px;
  }
  aside .logout {
    margin: 0;
  }
}
</style>
