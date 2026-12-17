function parseUTC(date: string) {
  const hasTimezone = /(?:Z|[+-]\d{2}:\d{2})$/i.test(date);
  return new Date(hasTimezone ? date : `${date}Z`);
}

export function formatDateTime(date: string) {
  return parseUTC(date).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  });
}

export function formatDate(date: string) {
  return parseUTC(date).toLocaleDateString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}
