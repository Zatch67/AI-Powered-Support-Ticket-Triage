const BASE_URL = process.env.REACT_APP_API_URL || "";

async function apiFetch(path, options = {}) {
  const url = `${BASE_URL}${path}`;
  const res = await fetch(url, {
    headers: { "Content-Type": "application/json", ...options.headers },
    ...options
  });

  let data;
  try { data = await res.json(); } catch { data = {}; }

  if (!res.ok) {
    const msg = data?.error || data?.message || `HTTP ${res.status}`;
    throw new Error(msg);
  }
  return data;
}

export const analyzeTicket = (message) =>
  apiFetch("/tickets/analyze", { method: "POST", body: JSON.stringify({ message }) });

export const fetchTickets = (params = {}) => {
  const qs = new URLSearchParams(
    Object.entries(params).filter(([, v]) => v != null && v !== "")
  ).toString();
  return apiFetch(`/tickets${qs ? `?${qs}` : ""}`);
};

export const fetchStats = () => apiFetch("/tickets/stats");
