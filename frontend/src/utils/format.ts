export const KB = 1024;
export const MB = 1024 * 1024;

export function formatSize(bytes: number): string {
  if (bytes >= MB) {
    const mb = bytes / MB;
    const str = mb >= 100 ? String(Math.round(mb)) : mb.toFixed(1).replace('.', ',');
    return `${str} МБ`;
  }
  if (bytes >= KB) {
    return `${Math.max(1, Math.round(bytes / KB))} КБ`;
  }
  return `${bytes} Б`;
}

export function formatDateTime(ts: number): string {
  const d = new Date(ts);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${p(d.getDate())}.${p(d.getMonth() + 1)}.${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}`;
}
