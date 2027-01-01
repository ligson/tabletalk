"""Exercise request framing without creating accounts or sending valid credentials."""
import errno
import json
import socket
import sys
import time

port = int(sys.argv[1]) if len(sys.argv) > 1 else 8080
body = json.dumps(dict(username='FrameTest', password='测试密码"123456',
                       captchaId='missing', captchaCode='invalid'), ensure_ascii=False).encode()
head = b'POST /api/v1/auth/register HTTP/1.1\r\nHost: localhost\r\n'
length = b'cOnTeNt-LeNgTh: %d\r\n' % len(body)


def check(parts, expected):
    with socket.create_connection(('127.0.0.1', port), 3) as conn:
        for part in parts:
            conn.sendall(part)
            time.sleep(.025)
        try:
            conn.shutdown(socket.SHUT_WR)
        except OSError as error:
            if error.errno != errno.ENOTCONN:
                raise
        response = conn.makefile('rb').read()
    headers, raw = response.split(b'\r\n\r\n', 1)
    result = json.loads(raw)
    assert int(headers.split()[1]) == result['httpCode'] == 400 and not result['success'], result
    assert expected in result['message'], result


prefix = head + length + b'\r\n'
cut = body.index('测'.encode()) + 1
for chunks in ([prefix + body], [prefix, body], [prefix[:-1], prefix[-1:] + body[:cut], body[cut:]]):
    check(chunks, 'captcha')
for bad in (length + length, b'Content-Length: -1\r\n', b'Content-Length: 8193\r\n',
            b'Transfer-Encoding: chunked\r\n', b'', length):
    check([head + bad + b'\r\n'], '请求格式')
print('HTTP framing and UTF-8 passed')
