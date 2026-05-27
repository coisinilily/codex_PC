/*
阿里云社区 QX 抓 Cookie 专用脚本

QX 重写示例:
^https?:\/\/developer\.aliyun\.com\/developer\/api\/(?:my\/user\/getUser|my\/score\/getUserScore|score\/pending\/getUserTotalPendingScore) url script-request-header https://raw.githubusercontent.com/<your_repo>/<path>/aliyun_web_cookie_capture_qx.js

变量名:
aliyunWeb_data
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
