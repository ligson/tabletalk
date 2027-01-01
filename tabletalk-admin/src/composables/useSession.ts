import { ref } from 'vue'
import { Modal } from 'ant-design-vue'
import { signOut } from '../api/auth'
import { SessionExpired, explain } from '../api/http'

export function useSession() {
  const username = ref(''),
    token = ref(''),
    loginError = ref(''),
    error = ref('')
  function start(account: string, key: string) {
    username.value = account
    token.value = key
    loginError.value = ''
  }
  function reset() {
    token.value = ''
    username.value = ''
    error.value = ''

    Modal.destroyAll()
  }
  function failed(e: unknown) {
    if (e instanceof SessionExpired) {
      reset()
      loginError.value = e.message
    } else error.value = explain(e)
  }
  async function logout() {
    try {
      await signOut(token.value)
      reset()
    } catch (e) {
      failed(e)
    }
  }
  return { username, token, loginError, error, start, failed, reset, logout }
}
