<script setup lang="ts">
import { ref, watch } from 'vue'
import { Modal as AModal, message } from 'ant-design-vue'
import { changePassword } from '../../api/auth'
import { explain, SessionExpired } from '../../api/http'

const props = defineProps<{ token: string }>()
const open = defineModel<boolean>('open', { required: true })
const emit = defineEmits<{ changed: []; failed: [error: unknown] }>()
const current = ref('')
const next = ref('')
const confirm = ref('')
const busy = ref(false)
const error = ref('')

watch(open, () => {
  current.value = next.value = confirm.value = error.value = ''
})

async function submit() {
  if (busy.value) return
  if (!current.value) {
    error.value = '请输入当前密码'
    return
  }
  if (!next.value.trim() || Array.from(next.value).length < 12) {
    error.value = '新密码至少需要 12 个字符，不能全为空格'
    return
  }
  if (next.value === current.value) {
    error.value = '新密码不能与当前密码相同'
    return
  }
  if (next.value !== confirm.value) {
    error.value = '两次输入的新密码不一致'
    return
  }
  busy.value = true
  error.value = ''
  try {
    await changePassword(props.token, {
      currentPassword: current.value,
      newPassword: next.value,
    })
    open.value = false
    emit('changed')
    message.success('密码已修改，请用新密码登录')
  } catch (e) {
    if (e instanceof SessionExpired) emit('failed', e)
    else error.value = explain(e)
  } finally {
    busy.value = false
  }
}
</script>
<template>
  <a-modal
    :open="open"
    title="修改管理员密码"
    :width="430"
    :footer="null"
    :closable="!busy"
    :keyboard="!busy"
    :mask-closable="false"
    destroy-on-close
    @cancel="open = false"
  >
    <form @submit.prevent="submit">
      <label for="current-password">当前密码</label>
      <a-input-password
        id="current-password"
        v-model:value="current"
        autocomplete="current-password"
        placeholder="请输入当前管理员密码"
        :disabled="busy"
      />
      <label for="new-password">新密码</label>
      <a-input-password
        id="new-password"
        v-model:value="next"
        autocomplete="new-password"
        placeholder="至少 12 个字符，可使用中文短句"
        :disabled="busy"
      />
      <label for="confirm-password">确认新密码</label>
      <a-input-password
        id="confirm-password"
        v-model:value="confirm"
        autocomplete="new-password"
        placeholder="再次输入新密码"
        :disabled="busy"
      />
      <p v-if="error" role="alert">{{ error }}</p>
      <p v-else>保存后将自动退出，请使用新密码重新登录。</p>
      <div class="actions">
        <a-button :disabled="busy" @click="open = false">取消</a-button>
        <a-button type="primary" html-type="submit" :loading="busy"
          >保存并重新登录</a-button
        >
      </div>
    </form>
  </a-modal>
</template>
<style scoped>
label {
  display: block;
  margin: 18px 0 7px;
}
p {
  color: #647973;
  font-size: 13px;
  margin: 14px 0 20px;
}
p[role='alert'] {
  color: #c33726;
}
.actions {
  display: flex;
  gap: 10px;
  justify-content: flex-end;
}
</style>
