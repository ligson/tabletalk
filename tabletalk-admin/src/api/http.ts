export async function request<T>(
  path: string,
  token = '',
  body?: object,
): Promise<T> {
  const response = await fetch('/api/v1/' + path, {
    method: body ? 'POST' : 'GET',
    signal: AbortSignal.timeout(10000),
    cache: 'no-store',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: 'Bearer ' + token } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  })
  const result = await response.json().catch(() => null)
  if (response.status === 401 && token)
    throw new SessionExpired('登录已失效，请重新登录')
  if (response.status === 404 && path === 'admin/login')
    throw Error('此服务未开启管理后台')
  if (!response.ok || !result?.success || result.httpCode !== response.status)
    throw Error(result?.message || '无法读取管理数据，请检查服务')
  return result.data as T
}
export class SessionExpired extends Error {}
export function explain(e: unknown) {
  return e instanceof TypeError || e instanceof DOMException
    ? '连接失败，请检查网络后重试'
    : (e as Error).message
}
