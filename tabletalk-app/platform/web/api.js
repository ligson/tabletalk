/* Online API adapter. Offline play never calls this module. */
const tabletalkApiOrigin = window.TABLETALK_API_ORIGIN ||
  ((location.protocol === "file:" || location.hostname === "127.0.0.1" || location.hostname === "localhost") ? "http://127.0.0.1:8080" : "");
window.tabletalkApi = {
  prefix: tabletalkApiOrigin + "/api/v1",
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
  authenticate(path, account, password, captchaId, captchaCode) {
    const field = path === "/auth/login" ? "identifier" : account.includes("@") ? "email" : "username";
    return this.envelope(path, {
      method: "POST",
      body: JSON.stringify({[field]:account,password,captchaId,captchaCode})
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
