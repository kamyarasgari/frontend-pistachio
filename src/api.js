/**
 * در حالت توسعه مستقیم به FastAPI وصل می‌شود (پورت 8000).
 * اگر پروکسی /api خطا داد، این روش 404 را برطرف می‌کند.
 */
function apiBase() {
  if (import.meta.env.VITE_API_URL) {
    return import.meta.env.VITE_API_URL.replace(/\/$/, "");
  }
  if (import.meta.env.DEV) {
    return "http://127.0.0.1:8000";
  }
  return "/api";
}

export const API = apiBase();

export async function fetchJSON(path, options = {}) {
  const url = `${API}${path}`;
  const res = await fetch(url, {
    ...options,
    headers: {
      ...(options.body instanceof FormData ? {} : { "Content-Type": "application/json" }),
      ...options.headers,
    },
  });
  if (!res.ok) {
    let detail = res.statusText;
    try {
      const j = await res.json();
      if (j.detail) detail = typeof j.detail === "string" ? j.detail : JSON.stringify(j.detail);
    } catch {
      /* ignore */
    }
    throw new Error(detail);
  }
  if (res.status === 204) return null;
  return res.json();
}

export function receiptUrl(filename) {
  return `${API}/receipts/${encodeURIComponent(filename)}`;
}

/** بررسی اینکه API هزینه‌های آینده را دارد */
export async function checkPlannedApiAvailable() {
  try {
    const h = await fetch(`${API}/health`);
    if (!h.ok) return false;
    const j = await h.json();
    return j.features?.planned_expenses === true;
  } catch {
    return false;
  }
}
