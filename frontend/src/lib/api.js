const BASE = "/api/crypto-analysis";

// ── Coin analysis ──────────────────────────────────────────────────────────────

/** `lang` = "vi" | "en": language of the criteria and threshold labels (Admin: Vietnamese). */
export async function fetchAnalysisConfig(lang = "vi") {
  const res = await fetch(`${BASE}/analysis/config?lang=${lang}`);
  if (!res.ok) throw new Error(lang === "en" ? "Could not load the settings" : "Không tải được cấu hình");
  return res.json();
}

/** Score one coin. Throws an Error whose message is ready to show, in `lang`. */
export async function analyzeCoin({ symbol, timeframe, thresholds, weights, lang = "vi" }) {
  const en = lang === "en";
  let res;
  try {
    res = await fetch(`${BASE}/analysis`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ symbol, timeframe, thresholds, weights, lang }),
    });
  } catch {
    throw new Error(en ? "Could not reach the server. Check your connection and try again." : "Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(
      typeof data.detail === "string" ? data.detail
        : Array.isArray(data.detail) ? (en ? "Invalid threshold or weight: " : "Giá trị ngưỡng hoặc trọng số không hợp lệ: ") + data.detail.map(e => e.loc.slice(-1)[0]).join(", ")
        : en ? `Server error (${res.status}).` : `Lỗi máy chủ (${res.status}).`
    );
  }
  return data;
}

/** `analysis` = the coin on screen ({symbol, timeframe, thresholds, weights}); the server recomputes it as context. */
export async function chat(message, history, analysis, lang = "vi") {
  const res = await fetch(`${BASE}/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message, history, analysis: analysis ? { ...analysis, lang } : null, lang }),
  });
  if (!res.ok) throw new Error("Chat request failed");
  return res.json(); // { reply, provider }
}

/** Score history of a coin: { t: [ms], series: { tf: [score|null] }, step, recorded }. */
export async function fetchScores(symbol, range, lang = "vi") {
  const res = await fetch(`${BASE}/scores?symbol=${encodeURIComponent(symbol)}&range=${range}`);
  if (!res.ok) throw new Error(lang === "en" ? "Could not load the score history" : "Không tải được lịch sử điểm");
  return res.json();
}

export async function fetchCoins() {
  const res = await fetch(`${BASE}/coins`);
  if (!res.ok) return [];
  return res.json();
}

// ── Admin ──────────────────────────────────────────────────────────────────────

const authH = (token) => ({ "Content-Type": "application/json", Authorization: `Bearer ${token}` });

export async function adminLogin(username, password) {
  const res = await fetch(`${BASE}/admin/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
  });
  if (res.status === 429) {
    const d = await res.json().catch(() => ({}));
    throw new Error(d.detail || "Sai quá nhiều lần. Vui lòng thử lại sau.");
  }
  if (!res.ok) throw new Error("Sai tên đăng nhập hoặc mật khẩu");
  return res.json(); // { access_token }
}

export async function adminGetCoins(token) {
  const res = await fetch(`${BASE}/admin/coins`, { headers: authH(token) });
  if (!res.ok) throw new Error("Không tải được dữ liệu");
  return res.json();
}

export async function adminSaveCoins(token, items) {
  const res = await fetch(`${BASE}/admin/coins`, { method: "PUT", headers: authH(token), body: JSON.stringify({ items }) });
  if (!res.ok) throw new Error("Lưu thất bại");
  return res.json();
}

export async function adminGetAi(token) {
  const res = await fetch(`${BASE}/admin/ai-settings`, { headers: authH(token) });
  if (!res.ok) throw new Error("Không tải được dữ liệu");
  return res.json();
}

export async function adminSaveAi(token, settings) {
  const res = await fetch(`${BASE}/admin/ai-settings`, { method: "PUT", headers: authH(token), body: JSON.stringify(settings) });
  if (!res.ok) throw new Error("Lưu thất bại");
  return res.json();
}

export async function adminChangePassword(token, current_password, new_password) {
  const res = await fetch(`${BASE}/admin/password`, { method: "PUT", headers: authH(token), body: JSON.stringify({ current_password, new_password }) });
  if (!res.ok) {
    const d = await res.json().catch(() => ({}));
    throw new Error(d.detail || "Đổi mật khẩu thất bại");
  }
  return res.json();
}

export async function adminGetWeights(token) {
  const res = await fetch(`${BASE}/admin/weights`, { headers: authH(token) });
  if (!res.ok) throw new Error("Không tải được trọng số");
  return res.json();
}

export async function adminLockWeights(token, locked) {
  const res = await fetch(`${BASE}/admin/weights/lock`, { method: "PUT", headers: authH(token), body: JSON.stringify({ locked }) });
  if (!res.ok) throw new Error("Lưu thất bại");
  return res.json();
}

export async function adminBacktestState(token) {
  const res = await fetch(`${BASE}/admin/backtest`, { headers: authH(token) });
  if (!res.ok) throw new Error("Không đọc được trạng thái backtest");
  return res.json(); // { state: "running" | "idle" | "failed" | "unavailable", schedule: { enabled: bool | null, next: ISO | null } }
}

export async function adminBacktestSchedule(token, enabled) {
  const res = await fetch(`${BASE}/admin/backtest/schedule`, { method: "PUT", headers: authH(token), body: JSON.stringify({ enabled }) });
  if (!res.ok) {
    const d = await res.json().catch(() => ({}));
    throw new Error(d.detail || "Không đổi được lịch backtest");
  }
  return res.json(); // { schedule }
}

export async function adminBacktestRun(token) {
  const res = await fetch(`${BASE}/admin/backtest/run`, { method: "POST", headers: authH(token) });
  if (!res.ok) {
    const d = await res.json().catch(() => ({}));
    throw new Error(d.detail || "Không khởi động được backtest");
  }
  return res.json();
}

export async function adminRollbackWeights(token, group) {
  const res = await fetch(`${BASE}/admin/weights/rollback`, { method: "POST", headers: authH(token), body: JSON.stringify({ group }) });
  if (!res.ok) {
    const d = await res.json().catch(() => ({}));
    throw new Error(d.detail || "Khôi phục thất bại");
  }
  return res.json();
}
