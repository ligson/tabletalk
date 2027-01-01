<script setup lang="ts">
import { ref, onMounted } from 'vue'
import {
  UserOutlined,
  LockOutlined,
  SafetyOutlined,
} from '@ant-design/icons-vue'
import Brand from '../../components/Brand.vue'
import CaptchaImage from './components/CaptchaImage.vue'
import { getCaptcha, signIn } from '../../api/auth'
import { explain } from '../../api/http'
import type { Captcha } from '../../types/admin'
const props = defineProps<{ notice: string }>()
const emit = defineEmits<{ login: [account: string, key: string] }>()
const username = ref(''),
  password = ref(''),
  code = ref(''),
  captcha = ref<Captcha>(),
  loginError = ref(props.notice),
  busy = ref(false)
onMounted(challenge)
async function challenge() {
  code.value = ''
  captcha.value = undefined
  try {
    captcha.value = await getCaptcha()
  } catch {
    loginError.value = '验证码加载失败，请点击验证码重试'
  }
}
async function login() {
  if (busy.value) return
  if (
    !username.value.trim() ||
    !password.value ||
    !code.value ||
    !captcha.value
  ) {
    loginError.value = '请填写管理员账号、密码和验证码'
    return
  }
  busy.value = true
  loginError.value = ''
  try {
    const result = await signIn({
      username: username.value.trim(),
      password: password.value,
      captchaId: captcha.value.captchaId,
      captchaCode: code.value.trim(),
    })
    password.value = ''
    emit('login', username.value.trim(), result.token)
  } catch (e) {
    loginError.value = explain(e)
    await challenge()
  } finally {
    busy.value = false
  }
}
</script>
<template>
  <div class="login">
    <section class="gate">
      <div class="art">
        <Brand />
        <div class="board"><b v-for="n in 6" :key="n"></b></div>
        <div class="caption">手谈 · 棋牌管理后台</div>
      </div>
      <form @submit.prevent="login">
        <small>TABLETALK &nbsp; / &nbsp; ADMIN</small>
        <h1>管理员登录</h1>
        <label>账号</label>
        <a-input
          size="large"
          v-model:value="username"
          placeholder="管理员账号"
          autocomplete="username"
          ><template #prefix><UserOutlined /></template
        ></a-input>
        <label>密码</label>
        <a-input-password
          size="large"
          v-model:value="password"
          placeholder="请输入密码"
          autocomplete="current-password"
          ><template #prefix><LockOutlined /></template
        ></a-input-password>
        <label>验证码</label>
        <div class="flex">
          <a-input
            size="large"
            v-model:value="code"
            placeholder="计算结果"
            inputmode="numeric"
            ><template #prefix><SafetyOutlined /></template
          ></a-input>
          <CaptchaImage :question="captcha?.question" @reload="challenge" />
        </div>
        <p role="alert">{{ loginError }}</p>
        <a-button
          type="primary"
          block
          size="large"
          html-type="submit"
          :loading="busy"
          >登录后台</a-button
        >
      </form>
    </section>
  </div>
</template>
<style scoped>
.login {
  display: grid;
  min-height: 100dvh;
  place-items: center;
  padding: 24px;
  background:
    radial-gradient(ellipse at top left, #dcebe5, transparent 70%), #f6f6f1;
}
.gate {
  width: min(910px, 100%);
  display: grid;
  grid-template-columns: 46% 54%;
  background: white;
  border-radius: 24px;
  box-shadow: 0 25px 80px #0b403d19;
  overflow: hidden;
}
.art {
  background: radial-gradient(ellipse at 85% 20%, #247666, #103f3a 70%);
  position: relative;
  padding: 38px;
  overflow: hidden;
  color: white;
}
.board {
  position: absolute;
  top: 22%;
  left: 1%;
  width: 470px;
  height: 350px;
  transform: rotate(-18deg);
  background:
    linear-gradient(#ccebd84a 1px, transparent 1px),
    linear-gradient(90deg, #ccebd84a 1px, transparent 1px);
  background-size: 69px 69px;
}
.board b {
  width: 62px;
  height: 62px;
  border-radius: 50%;
  position: absolute;
  left: 107px;
  top: 107px;
  background: radial-gradient(circle at 30% 24%, #536363, #102325 50%, #061615);
  box-shadow:
    0 6px 0 #071c1a,
    0 13px 14px #051c1877;
}
.board b:nth-child(even) {
  background: radial-gradient(circle at 32% 20%, #fff, #efeee1 52%, #c8c6b7);
  box-shadow:
    0 6px 0 #b6b5a4,
    0 13px 14px #051c1877;
}
.board b:nth-child(2) {
  left: 176px;
}
.board b:nth-child(3) {
  left: 176px;
  top: 176px;
}
.board b:nth-child(4) {
  left: 245px;
  top: 176px;
}
.board b:nth-child(5) {
  left: 245px;
  top: 245px;
}
.board b:nth-child(6) {
  left: 314px;
  top: 107px;
}
.caption {
  position: absolute;
  bottom: 38px;
  letter-spacing: 0.18em;
  color: #cde2d9;
}
.gate form {
  padding: 60px clamp(30px, 5vw, 72px);
}
form small {
  color: #177663;
  font-size: 11px;
  letter-spacing: 0.2em;
  font-weight: bold;
}
form h1 {
  margin: 12px 0 32px;
}
form label {
  display: block;
  margin: 19px 0 9px;
  font-weight: 500;
}
form p {
  font-size: 13px;
  min-height: 20px;
  color: #c34539;
  margin: 10px 0;
}
form .ant-input-affix-wrapper,
.gate .ant-btn {
  height: 44px;
}
form :deep(.ant-input-prefix) {
  color: #859a96;
  margin-right: 10px !important;
}
@media (max-width: 760px) {
  .gate {
    display: block;
  }
  .login {
    padding: 14px;
  }
  .gate form {
    padding: 32px 22px;
  }
  .art {
    padding: 18px 24px;
  }
  .board,
  .caption {
    display: none;
  }
}
</style>
