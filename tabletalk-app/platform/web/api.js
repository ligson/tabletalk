/* Online API adapter. Offline play never calls this module. */
window.tabletalkApi = {
  prefix: "/api/v1",
  envelope: async function (path, options) {
    const response = await fetch(this.prefix + path, Object.assign({
      headers: {"Accept": "application/json", "Content-Type": "application/json"}
    }, options || {}));
    const body = await response.json();
    if (typeof body.success !== "boolean" || typeof body.message !== "string" ||
        typeof body.httpCode !== "number" || !body.data ||
        body.httpCode !== response.status) {
      throw new Error("服务端响应不符合统一 Envelope 规范");
    }
    return body;
  },
  captcha: function () {
    return this.envelope("/auth/captcha", {method: "GET"});
  },
  login: function (identifier, password, captchaId, captchaCode) {
    return this.envelope("/auth/login", {
      method: "POST",
      body: JSON.stringify({identifier: identifier, password: password,
        captchaId: captchaId, captchaCode: captchaCode})
    });
  },
  register: function (account, password, captchaId, captchaCode) {
    const body = account.indexOf("@") >= 0 ? {email: account} : {username: account};
    body.password = password;
    body.captchaId = captchaId;
    body.captchaCode = captchaCode;
    return this.envelope("/auth/register", {
      method: "POST",
      body: JSON.stringify(body)
    });
  },
  rooms: function (token) {
    return this.envelope("/rooms", {
      headers: {"Authorization": "Bearer " + token}
    });
  },
  createRoom: function (token, game) {
    return this.envelope("/rooms", {
      method: "POST",
      headers: {"Authorization": "Bearer " + token},
      body: JSON.stringify({game: game})
    });
  }
};
