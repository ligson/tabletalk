import { createApp } from 'vue'
import {
  Button,
  ConfigProvider,
  Drawer,
  Empty,
  Input,
  Select,
  Table,
  Tag,
  Alert,
  Switch,
} from 'ant-design-vue'
import 'ant-design-vue/dist/reset.css'
import App from './App.vue'
import './styles/base.css'

const app = createApp(App)
for (const component of [
  Button,
  ConfigProvider,
  Drawer,
  Empty,
  Input,
  Select,
  Table,
  Tag,
  Alert,
  Switch,
])
  app.use(component)
app.mount('#app')
