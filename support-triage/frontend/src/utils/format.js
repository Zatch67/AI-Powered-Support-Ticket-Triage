export function priorityLabel(p) {
  const map = { P0: "P0 · Critical", P1: "P1 · High", P2: "P2 · Medium", P3: "P3 · Low" };
  return map[p] || p;
}

export function categoryClass(cat) {
  return `badge-cat-${(cat || "Other").replace(/\s+/g, "-")}`;
}

export function formatDate(dateStr) {
  if (!dateStr) return "—";
  const d = new Date(dateStr + (dateStr.endsWith("Z") ? "" : "Z"));
  return d.toLocaleString("en-US", {
    month: "short", day: "numeric",
    hour: "2-digit", minute: "2-digit"
  });
}

export function truncate(str, n = 80) {
  if (!str) return "";
  return str.length > n ? str.slice(0, n) + "…" : str;
}
