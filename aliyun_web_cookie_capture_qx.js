/*
new Env('阿里云社区');
@Author: Leiyiyan / patched for QX capture

@Description:
阿里云社区 QX 抓 Cookie 专用脚本，仅用于获取 aliyunWeb_data。

变量名: aliyunWeb_data(Cookie)

[Script]
http-request ^https?:\/\/developer\.aliyun\.com\/developer\/api\/(?:my\/user\/getUser|my\/score\/getUserScore|score\/pending\/getUserTotalPendingScore) script-path=https://raw.githubusercontent.com/coisinilily/codex_PC/main/aliyun_web_cookie_capture_qx.js, timeout=60, tag=阿里云Web Cookie
cron "0 7,13 * * *" script-path=https://raw.githubusercontent.com/leiyiyan/resource/main/script/aliyun_web/aliyun_web.js, tag=阿里云社区日常任务

[MITM]
hostname = developer.aliyun.com
*/

const ckName = "aliyunWeb_data";

function parseJson(text, fallback = null) {
  try {
    return JSON.parse(text);
  } catch {
    return fallback;
  }
}

function getVal(key) {
  return $prefs.valueForKey(key);
}

function setVal(val, key) {
  return $prefs.setValueForKey(String(val), key);
}

function getJson(key, fallback) {
  const value = getVal(key);
  return value ? parseJson(value, fallback) : fallback;
}

function setJson(value, key) {
  return setVal(JSON.stringify(value), key);
}

function normalizeHeaders(headers = {}) {
  return Object.fromEntries(
    Object.entries(headers).map(([key, value]) => [String(key).toLowerCase(), value]),
  );
}

function pickCookieValue(cookie, name) {
  const match = new RegExp(`${name}=([^;]*)`).exec(cookie);
  return match?.[1] || "";
}

function notify(title, subtitle, message) {
  $notify(title, subtitle, message);
}

(function main() {
  const request = typeof $request !== "undefined" ? $request : null;
  const response = typeof $response !== "undefined" ? $response : null;

  if (!request?.headers || request.method === "OPTIONS") {
    return $done({});
  }

  const headers = normalizeHeaders(request.headers);
  const cookie = headers.cookie || "";
  if (!cookie) {
    notify("阿里云社区", "⛔️ 获取Cookie失败", "请求头里没有 Cookie");
    return $done({});
  }

  const profile = response?.body ? parseJson(response.body, null) : null;
  const nickname =
    profile?.data?.nickname ||
    pickCookieValue(cookie, "login_aliyunid_pk") ||
    pickCookieValue(cookie, "cna") ||
    "aliyunWeb";
  const avatar = profile?.data?.avatar || "";

  const current = getJson(ckName, []);
  const account = {
    userId: nickname,
    userName: nickname,
    avatar,
    token: cookie,
  };

  const next = Array.isArray(current) ? current : [];
  const index = next.findIndex((item) => item?.userId === account.userId);
  if (index >= 0) {
    next[index] = account;
  } else {
    next.push(account);
  }

  setJson(next, ckName);
  notify("阿里云社区", `🎉 ${account.userName} 更新token成功!`, "");
  $done({});
})();
