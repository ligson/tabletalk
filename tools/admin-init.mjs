// Run with stdin redirected from a password prompt. Never pass a password in argv.
import { randomBytes, pbkdf2Sync } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'

const [, , username, file] = process.argv
if (!username?.trim() || !file) throw Error('请指定管理员账号和新凭据文件路径')
const password = readFileSync(0,'utf8').replace(/\r?\n$/, '')
if (!password.trim() || Array.from(password).length < 12) throw Error('请使用至少 12 位密码')
const salt = randomBytes(24).toString('hex')
const digest = pbkdf2Sync(password, salt, 600000, 32, 'sha256').toString('hex')
writeFileSync(file, JSON.stringify({ username:username.trim(), salt, digest }), { flag:'wx', mode:0o600 })
