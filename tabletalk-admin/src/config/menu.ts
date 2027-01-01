import {
  AppstoreOutlined,
  TeamOutlined,
  LayoutOutlined,
} from '@ant-design/icons-vue'
import Overview from '../views/overview/index.vue'
import Users from '../views/users/index.vue'
import Rooms from '../views/rooms/index.vue'
import type { Component } from 'vue'

export type MenuKey = 'overview' | 'users' | 'rooms'
export const menu: Record<
  MenuKey,
  { label: string; title: string; icon: Component; view: Component }
> = {
  overview: {
    label: '概览',
    title: '运营概览',
    icon: AppstoreOutlined,
    view: Overview,
  },
  users: {
    label: '用户管理',
    title: '用户管理',
    icon: TeamOutlined,
    view: Users,
  },
  rooms: {
    label: '房间管理',
    title: '房间管理',
    icon: LayoutOutlined,
    view: Rooms,
  },
}
export type Navigate = (page: MenuKey, filter?: string, query?: string) => void
