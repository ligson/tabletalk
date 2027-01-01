import { message, Modal } from 'ant-design-vue'
import type { User } from '../../types/admin'
import { explain } from '../../api/http'
import { useSnapshot } from '../../composables/useSnapshot'
export function useAccountActions() {
  const { name, changeAccess, refresh, failed } = useSnapshot()
  function toggle(u: User) {
    const verb = u.disabled ? '恢复' : '停用'
    Modal.confirm({
      title: verb + '账号「' + name(u.id) + '」？',
      content: u.disabled
        ? '恢复后该玩家可以重新登录。'
        : '立即退出该玩家的会话，保留好友和战绩。',
      okText: verb,
      cancelText: '取消',
      okType: u.disabled ? 'primary' : 'danger',
      async onOk() {
        try {
          await changeAccess(u.id, !u.disabled)
          message.success('账号已' + verb)
          await refresh()
        } catch (e) {
          failed(e)
          message.error(explain(e))
        }
      },
    })
  }
  return { toggle }
}
